import { withSupabase } from "npm:@supabase/server@1";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-luma-scheduler-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const normalizeAdmin = (value: string) => normalize(value)
  .replace(/^(estado|state|province|provincia|departamento|department|region)\\s+(de|do|da|of|del|the)\\s+/, "")
  .replace(/^(estado|state|province|provincia|departamento|department|region)\\s+/, "")
  .replace(/\\s+(state|province|provincia|department|region)$/, "")
  .trim();
const countryCodes: Record<string,string> = {
  "brasil":"BR","brazil":"BR","br":"BR","usa":"US","us":"US","united states":"US","mexico":"MX",
  "dominican republic":"DO","aruba":"AW","spain":"ES","espanha":"ES",
  "france":"FR","franca":"FR","thailand":"TH","tailandia":"TH","canada":"CA",
  "italy":"IT","italia":"IT","portugal":"PT","germany":"DE","alemanha":"DE",
  "united kingdom":"GB","uk":"GB","japan":"JP","australia":"AU"
};
const cityAliases: Record<string,string> = {
  "porto de galinhas":"Ipojuca",
  "porto de galinhas, ipojuca":"Ipojuca",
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

export default {
  fetch: withSupabase({ auth: "none" }, async (req: Request, ctx: any) => {
    if (req.method !== "POST") return Response.json({ error: "method_not_allowed" }, { status: 405, headers: cors });
    const admin = ctx.supabaseAdmin;
    if (!admin) return Response.json({ error: "admin_client_unavailable" }, { status: 500, headers: cors });

    const schedulerToken = req.headers.get("x-luma-scheduler-token") || "";
    if (schedulerToken.length < 32) {
      return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
    }
    const { data: schedulerAuthorized, error: schedulerAuthError } = await admin.rpc(
      "luma_verify_scheduler_token",
      { p_token: schedulerToken }
    );
    if (schedulerAuthError || schedulerAuthorized !== true) {
      return Response.json({ error: "unauthorized" }, { status: 401, headers: cors });
    }

    try {
      const { data: resorts, error: listError } = await admin
        .from("resorts")
        .select("id,city,state,country")
        .is("latitude", null)
        .is("geo_status", null)
        .limit(250);
      if (listError) throw listError;

      const groups = new Map<string, { city:string; state:string|null; country:string; ids:string[] }>();
      for (const resort of (resorts || []) as Array<{id:string;city:string;state:string|null;country:string}>) {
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
        const queryCity = cityAliases[normalize(group.city)] || group.city.replace(/\s*\([^)]*\)\s*/g, " ").trim();
        const usedMunicipalityAlias = normalize(queryCity) !== normalize(group.city);
        const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
        geoUrl.search = new URLSearchParams({ name: queryCity, count: "50", language: "en", format: "json" }).toString();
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
        const expectedState = normalizeAdmin(group.state && wantedCountryCode === "BR"
          ? (brazilStates[String(group.state).toUpperCase()] || group.state)
          : (group.state || ""));
        const exact = results.find((item: any) => {
          const sameName = normalize(String(item.name || "")) === normalize(queryCity);
          const sameCountry = wantedCountryCode
            ? String(item.country_code || "").toUpperCase() === wantedCountryCode
            : normalize(String(item.country || "")) === normalize(group.country);
          const actualState = normalizeAdmin(String(item.admin1 || ""));
          const sameState = !expectedState || actualState === expectedState;
          return sameName && sameCountry && sameState;
        });

        if (!exact || !Number.isFinite(exact.latitude) || !Number.isFinite(exact.longitude)) {
          const { error } = await admin.from("resorts").update({
            geo_status: "not_found",
            geo_attempted_at: new Date().toISOString(),
          }).in("id", group.ids);
          if (error) throw error;
          skipped.push({ city: group.city, reason: "no_exact_city_country_state_match" });
          await wait(250);
          continue;
        }

        const { data: updatedRows, error: updateError } = await admin.from("resorts").update({
          latitude: exact.latitude,
          longitude: exact.longitude,
          geo_precision: usedMunicipalityAlias ? "municipality_center" : "city_center",
          geo_source: "open-meteo-geocoding",
          geo_status: "verified",
          geo_attempted_at: new Date().toISOString(),
          geo_updated_at: new Date().toISOString(),
        }).in("id", group.ids).select("id");
        if (updateError) throw updateError;
        processed.push({
          city: group.city, state: group.state, country: group.country,
          precision: usedMunicipalityAlias ? "municipality_center" : "city_center", updated: (updatedRows || []).length,
        });
        await wait(250);
      }

      return Response.json({
        ok: true,
        processed_groups: processed.length,
        updated_resorts: processed.reduce((sum, item) => sum + item.updated, 0),
        remaining_groups: Math.max(0, groups.size - processed.length - skipped.length),
        note: "Coordinates represent verified city centers, not exact resort entrances or member locations.",
        processed,
        skipped,
      }, { headers: { ...cors, "Cache-Control": "no-store" } });
    } catch (error) {
      console.error("Destination geocoding failed:", error);
      return Response.json({ error: "destination_geocoding_failed" }, { status: 500, headers: cors });
    }
  }),
};
