#!/bin/bash
cd ~/starmap && ./build.sh skyprint-starmap.netlify.app >/dev/null && cd /tmp/dist && python3 -c "
import zipfile,os
z=zipfile.ZipFile('/tmp/site.zip','w',zipfile.ZIP_DEFLATED)
for r,d,f in os.walk('.'):
  for n in f:
    p=os.path.join(r,n)[2:]; z.write(p,p)
z.close()"
TOK=$(cat /tmp/.nt)
curl -s -X POST -H "Authorization: Bearer $TOK" -H 'Content-Type: application/zip' --data-binary @/tmp/site.zip https://api.netlify.com/api/v1/sites/5a096cc5-3644-4a9a-8693-0f61b827ef16/deploys | jq -r '.id,.state'
sleep 8; curl -s -H "Authorization: Bearer $TOK" https://api.netlify.com/api/v1/sites/5a096cc5-3644-4a9a-8693-0f61b827ef16 | jq -r '.published_deploy.state'
