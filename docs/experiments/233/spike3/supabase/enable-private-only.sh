#!/bin/bash
# Realtime's "private channels only" is a tenant setting, private_only. The local config (supabase/config.jsonc, CLI
# 3.4.0) has no key for it: it appears only in the hosted project's settings. So, on the local stack only, this sets
# it through Realtime's own tenant API, from inside the Realtime container, with a short-lived admin JWT signed with the
# container's API_JWT_SECRET (the local default). Run after `supabase start` and after every `supabase db reset`: both
# restart Realtime, which re-seeds its tenant (SEED_SELF_HOST) with private_only false.
#
# Tried first, and why not: writing _realtime.tenants with SQL. The postgres role is refused ("permission denied for
# table tenants"); as supabase_admin the row changes, but Realtime keeps serving its cached tenant (its health check
# reads the tenant every second), so whether a later join was refused depended on timing. One run refused public
# joins, the next did not. The tenant API updates the row and invalidates the cache together.
set -euo pipefail
C=supabase_realtime_fish-spike3
for i in $(seq 1 60); do
  [ "$(docker inspect -f '{{.State.Health.Status}}' $C 2>/dev/null)" = healthy ] && break
  sleep 1
done
SECRET=$(docker inspect $C --format '{{range .Config.Env}}{{println .}}{{end}}' | sed -n 's/^API_JWT_SECRET=//p')
JWT=$(S="$SECRET" node -e '
const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");
const h=b({alg:"HS256",typ:"JWT"}),p=b({role:"supabase_admin",exp:Math.floor(Date.now()/1000)+120});
console.log(h+"."+p+"."+c.createHmac("sha256",process.env.S).update(h+"."+p).digest("base64url"))')
docker exec $C curl -sS -f -o /dev/null -X PATCH -H "Authorization: Bearer $JWT" -H 'content-type: application/json' \
  -d '{"tenant":{"private_only":true}}' http://127.0.0.1:4000/api/tenants/realtime-dev
docker exec $C curl -sS -f -H "Authorization: Bearer $JWT" http://127.0.0.1:4000/api/tenants/realtime-dev \
  | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const t=JSON.parse(s).data;console.log("realtime tenant",t.name,"private_only =",t.private_only);process.exit(t.private_only?0:1)})'
