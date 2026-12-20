import { z } from "zod";

// Zod, nesne şeması kurulurken eval'i Function("") ile yoklar; CSP bunu engeller ve tarayıcı her
// sayfada ihlal raporu üretir. JIT kapalıyken yoklama yapılmaz. Ayar ilk şema kurulmadan önce
// çalışmalı: zod'a ulaşan istemci bileşenleri bunu ilk import olarak alır.
z.config({ jitless: true });
