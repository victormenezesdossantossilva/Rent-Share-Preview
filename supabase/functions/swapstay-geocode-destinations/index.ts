import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const countryCodes: Record<string,string> = {
  "brasil":"BR","brazil":"BR","usa":"US","united states":"US","mexico":"MX",
  "dominican republic":"DO","aruba":"AW","spain":"ES","espanha":"ES",
  "france":"FR","franca":"FR","thailand":"TH","tailandia":"TH","canada":"CA",
  "italy":"IT","italia":"IT","portugal":"PT","germany":"DE","alemanha":"DE",
  "united kingdom":"GB","uk":"GB","japan":"JP","australia":"AU"
};
const brazilStates: Record<string,string> = {
  "AC":"Acre","AL":"Alagoas","AP":"Amapá","AM":"Amazonas","BA":"Bahia","CE":"Ceará",
  "DF":"Distrito Federal","ES":"Espírito Santo","GO":"Goiás","MA":"Maranhão","MT":"Mato Grosso",
  "MS":"Mato Grosso do Sul","MG":"Minas Gerais","PA":"Pará","PB":"Paraíba","PR":"Paraná",
  "PE":"Pernambuco","PI":"Piauí","RJ":"Rio de Janeiro","RN":"Rio Grande do Norte",
  "RS":"Rio Grande do Sul","RO":"Rondônia","RR":"Roraima","SC":"Santa Catarina",
  "SP":"São Paulo","SE":"Sergipe","TO":"Tocantins"
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return Response.json({ error: "method_not_allowed" }, { status: 405, headers: cors });

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return Response.json({ error: "server_not_configured" }, { status: 500, headers: cors });

  const headers = { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" };
  try {
    const listUrl = new URL(supabaseUrl + "/rest/v1/resorts");
    listUrl.search = new URLSearchParams({
      select: "id,city,state,country",
      is_catalog: "eq.true",
      latitude: "is.null",
      geo_status: "is.null",
      limit: "250",
    }).toString();
    const listResponse = await fetch(listUrl, { headers });
    if (!listResponse.ok) throw new Error("catalog_read_failed:" + listResponse.status);
    const resorts = await listResponse.json() as Array<{id:string;city:string;state:string|null;country:string}>;
    const groups = new Map<string, { city:string; state:string|null; country:string; ids:string[] }>();
    for (const resort of resorts) {
      const city = String(resort.city || "").trim();
      const country = String(resort.country || "").trim();
      if (!city || !country) continue;
      const key = [normalize(city), normalize(resort.state || ""), normalize(country)].join("|");
      const group = groups.get(key) || { city, state: resort.state, country, ids: [] };
      group.ids.push(resort.id);
      groups.set(key, group);
    }

    const processed: Array<{city:string;state:string|null;country:string;precision:string;updated:number}> = [];
    const skipped: Array<{city:string;reason:string}> = [];
    for (const group of [...groups.values()].slice(0, 6)) {
      const queryCity = group.city.replace(/\s*\([^)]*\)\s*/g, " ").trim();
      const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
      geoUrl.search = new URLSearchParams({ name: queryCity, count: "10", language: "en", format: "json" }).toString();
      let geoData: any = null;
      try {
        const geoResponse = await fetch(geoUrl, { headers: { "User-Agent": "SwapStay/1.0 destination-geocoding" } });
        if (!geoResponse.ok) throw new Error("geocoder_http_" + geoResponse.status);
        geoData = await geoResponse.json();
      } catch (error) {
        skipped.push({ city: group.city, reason: String(error) });
        await wait(250);
        continue;
      }
      const results = Array.isArray(geoData?.results) ? geoData.results : [];
      const wantedCountryCode = countryCodes[normalize(group.country)];
      const expectedState = group.state && wantedCountryCode === "BR"
        ? normalize(brazilStates[String(group.state).toUpperCase()] || group.state)
        : normalize(group.state || "");
      const exact = results.find((item: any) => {
        const sameName = normalize(String(item.name || "")) === normalize(queryCity);
        const sameCountry = wantedCountryCode
          ? String(item.country_code || "").toUpperCase() === wantedCountryCode
          : normalize(String(item.country || "")) === normalize(group.country);
        const actualState = normalize(String(item.admin1 || ""));
        const sameState = !expectedState || actualState === expectedState;
        return sameName && sameCountry && sameState;
      });
      if (!exact || !Number.isFinite(exact.latitude) || !Number.isFinite(exact.longitude)) {
        const failedUrl = new URL(supabaseUrl + "/rest/v1/resorts");
        failedUrl.search = new URLSearchParams({ id: "in.(" + group.ids.join(",") + ")" }).toString();
        await fetch(failedUrl, {
          method: "PATCH",
          headers: { ...headers, Prefer: "return=minimal" },
          body: JSON.stringify({ geo_status: "not_found", geo_attempted_at: new Date().toISOString() }),
        });
        skipped.push({ city: group.city, reason: "no_exact_city_country_state_match" });
        await wait(250);
        continue;
      }

      const patchUrl = new URL(supabaseUrl + "/rest/v1/resorts");
      patchUrl.search = new URLSearchParams({ id: "in.(" + group.ids.join(",") + ")" }).toString();
      const patchResponse = await fetch(patchUrl, {
        method: "PATCH",
        headers: { ...headers, Prefer: "return=representation" },
        body: JSON.stringify({
          latitude: exact.latitude,
          longitude: exact.longitude,
          geo_precision: "city_center",
          geo_source: "open-meteo-geocoding",
          geo_status: "verified",
          geo_attempted_at: new Date().toISOString(),
          geo_updated_at: new Date().toISOString(),
        }),
      });
      if (!patchResponse.ok) {
        skipped.push({ city: group.city, reason: "catalog_update_failed_" + patchResponse.status });
      } else {
        const updatedRows = await patchResponse.json();
        processed.push({ city: group.city, state: group.state, country: group.country, precision: "city_center", updated: Array.isArray(updatedRows) ? updatedRows.length : 0 });
      }
      await wait(250);
    }

    const remaining = Math.max(0, groups.size - processed.length - skipped.length);
    return Response.json({
      ok: true,
      processed_groups: processed.length,
      updated_resorts: processed.reduce((sum, item) => sum + item.updated, 0),
      remaining_groups: remaining,
      note: "Coordinates represent verified city centers, not exact resort entrances or member locations.",
      processed,
      skipped,
    }, { headers: { ...cors, "Cache-Control": "no-store" } });
  } catch (error) {
    return Response.json({ error: "destination_geocoding_failed", message: String(error) }, { status: 500, headers: cors });
  }
});
