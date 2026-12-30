import {createClient} from "npm:@supabase/supabase-js@2.121.0";
import {makeHandler} from "./handler.mjs";
const admin = createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
});
Deno.serve(makeHandler(admin,Deno.env.get("SWAPSTAY_ERASURE_ORIGIN")||"https://rent-share-preview2.pages.dev"));
