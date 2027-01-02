function validDate(text){
 if(typeof text!=='string'||!/^\d{4}-\d\d-\d\d$/.test(text))return false;
 const date=new Date(text+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().startsWith(text);
}
export async function quotedRental(req,user,supabase,json){
 if(req.method!=='POST')return json({error:'method_not_allowed'},405);
 const b=await req.json().catch(()=>null);
 if(!b||!user?.id||b.renter_id!==user.id)return json({error:'account_changed'},409);
 if(typeof b.listing_id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(b.listing_id)
  ||b.currency!=='BRL'||!['string','number'].includes(typeof b.price)
  ||!/^\d{1,12}(?:\.\d{1,2})?$/.test(String(b.price))
  ||!validDate(b.start_date)||!validDate(b.end_date)||b.start_date>=b.end_date)
  return json({error:'invalid_rental_quote'},400);
 const {data,error}=await supabase.rpc('create_quoted_rental_booking',{
  p_listing_id:b.listing_id,p_expected_price:b.price,p_start_date:b.start_date,p_end_date:b.end_date
 });
 if(error){
  const conflicts=['week_rights_required','market_paused','market_terms_required','session_required','rental_quote_changed','listing_changed_retry','listing_unavailable','listing_not_found','week_already_booked'];
  if(conflicts.includes(error.message))return json({error:error.message},409);
  if(['cannot_rent_own_listing','invalid_rental_quote'].includes(error.message))return json({error:error.message},400);
  return json({error:'booking_unavailable'},503);
 }
 return json({booking:data});
}
