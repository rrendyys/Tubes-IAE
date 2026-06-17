[1mdiff --git a/auth-service.js b/auth-service.js[m
[1mindex 2852564..e6d19e7 100644[m
[1m--- a/auth-service.js[m
[1m+++ b/auth-service.js[m
[36m@@ -13,7 +13,7 @@[m [mapp.use(cors());[m
 // Koneksi ke Database MySQL[m
 const db = mysql.createConnection({[m
     host: process.env.DB_HOST || '127.0.0.1',[m
[31m-    port: process.env.DB_PORT || 3305,[m
[32m+[m[32m    port: process.env.DB_PORT || 3306,[m
     user: process.env.DB_USER || 'root',[m
     password: process.env.DB_PASSWORD || '',[m
     database: process.env.DB_NAME || 'IAE'[m
