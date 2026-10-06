#!/bin/bash
# usage: build.sh host  -> /tmp/starmap.zip
rm -rf /tmp/dist && cp -r site /tmp/dist && cd /tmp/dist
sed -i "s#SITE_URL#$1#g" index.html robots.txt
cat > sitemap.xml <<X
<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://$1/</loc></url><url><loc>https://$1/privacy.html</loc></url></urlset>
X
[ -f /tmp/ga.txt ] && python3 - <<P
s=open('index.html').read();g=open('/tmp/ga.txt').read();open('index.html','w').write(s.replace('<!--GA4-->',g))
t=open('privacy.html').read();open('privacy.html','w').write(t.replace('<!--GA4-->',g))
P
[ -f /tmp/gsc.txt ] && cp /tmp/gsc.txt /tmp/dist/$(cat /tmp/gsc.name)
rm -f /tmp/starmap.zip; zip -qr /tmp/starmap.zip . ; ls -la /tmp/starmap.zip
