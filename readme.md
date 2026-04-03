# FGP Call Center Huawei AICC (by Frank GP)

https://chromewebstore.google.com/detail/fgp-call-center/ogohgcodiaihejpibflhoimpjjcklhfl

---

### Iniciar un servidor HTML accesible en https://10.189.8.188:28090 / http://localhost:28090

```sh
python -m http.server 28090 --bind 10.189.8.188
```

---

"matches": ["<all_urls>"],
"matches": ["https://10.189.8.188:28090/*"],
"matches": ["https://10.189.8.188:28090/*", "http://127.0.0.1:5500/*"],
"matches": ["https://10.189.8.188:28090/*", "http://127.0.0.1:5500/*", "file:///*"],
