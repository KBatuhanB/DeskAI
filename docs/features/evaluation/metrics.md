# RAGAS Metrikleri

RAGAS (Retrieval-Augmented Generation Assessment) sisteminde kullanılan metrikler hakkında detaylı açıklamalar.

## Metrik Özeti

| Metrik | Kısaltma | Ölçüm Alanı | Ağırlık |
|--------|----------|-------------|---------|
| Context Precision | CP | Retrieval Kalitesi | %15 |
| Context Recall | CR | Retrieval Kapsamı | %15 |
| Faithfulness | F | Hallucination Kontrolü | %25 |
| Answer Relevancy | AR | Yanıt Alakalılığı | %25 |
| Answer Correctness | AC | Yanıt Doğruluğu | %20 |

## Retrieval Metrikleri

### Context Precision (Bağlam Hassasiyeti)

**Ne Ölçer?**
Getirilen dökümanların gerçekten soruyla alakalı olup olmadığını ölçer.

**Formül:**
```
Context Precision = Alakalı Getirilen Dökümanlar / Toplam Getirilen Dökümanlar
```

**Örnek:**
- 5 döküman getirildi
- 4 tanesi gerçekten alakalı
- Context Precision = 4/5 = 0.80

**Yüksek Skor İçin:**
- Semantic search threshold'larını optimize edin
- Chunk boyutlarını doğru ayarlayın
- Intent routing'i iyileştirin

**Düşük Skor Sebepleri:**
- Çok geniş arama parametreleri
- Alakasız dökümanların vektör uzayında yakın olması
- Yanlış chunk sınırları

### Context Recall (Bağlam Kapsamı)

**Ne Ölçer?**
Yanıt için gerekli tüm bilgilerin dökümanlardan getirilip getirilmediğini ölçer.

**Formül:**
```
Context Recall = Ground Truth'u Destekleyen Getirilen Bilgiler / Ground Truth İçin Gerekli Tüm Bilgiler
```

**Örnek:**
- Ground truth 5 önemli bilgi içeriyor
- Getirilen dökümanlar 4 tanesini kapsıyor
- Context Recall = 4/5 = 0.80

**Yüksek Skor İçin:**
- Knowledge base'i genişletin
- Daha fazla kaynak dökümanı ekleyin
- Chunk overlap oranını artırın

**Düşük Skor Sebepleri:**
- Eksik knowledge base dökümanları
- Çok kısa chunk boyutları
- Yetersiz embedding kalitesi

## Generation Metrikleri

### Faithfulness (Sadakat/Uyum)

**Ne Ölçer?**
Üretilen yanıtın sadece getirilen context'e dayanıp dayanmadığını ölçer. Hallucination tespiti için kritiktir.

**Formül:**
```
Faithfulness = Context'te Desteklenen İddialar / Yanıttaki Toplam İddialar
```

**Örnek:**
- Yanıtta 10 iddia/bilgi var
- 8 tanesi context'te açıkça destekleniyor
- 2 tanesi model tarafından uydurulmuş
- Faithfulness = 8/10 = 0.80

**Yüksek Skor İçin:**
- System prompt'ta "sadece verilen bilgilere dayan" talimatı
- Temperature'ı düşük tutun (0.3)
- "Bilmiyorum" demesi için cesaretlendirin

**Düşük Skor Sebepleri:**
- Model hallucination yapıyor
- Context yetersiz kalıyor, model tamamlıyor
- Temperature çok yüksek

### Answer Relevancy (Yanıt Alakalılığı)

**Ne Ölçer?**
Üretilen yanıtın müşterinin sorusuna ne kadar alakalı olduğunu ölçer.

**Formül:**
```
Answer Relevancy = Yanıttan Üretilen Soruların Orjinal Soruyla Benzerliği
```

**Değerlendirme Yöntemi:**
1. Yanıttan potansiyel sorular üretilir
2. Bu sorular orijinal soruyla karşılaştırılır
3. Semantic benzerlik hesaplanır

**Örnek:**
- Müşteri: "Kargom nerede?"
- Yanıt: "Siparişiniz İstanbul dağıtım merkezinde, yarın teslim edilecek."
- Üretilen soru: "Siparişim ne durumda?"
- Benzerlik yüksek → Yüksek relevancy

**Yüksek Skor İçin:**
- Soruya doğrudan cevap verin
- Alakasız bilgilerden kaçının
- Kısa ve öz tutun

**Düşük Skor Sebepleri:**
- Uzun ve alakasız paragraflar
- Soruyu yanlış anlamış
- Çok genel yanıtlar

### Answer Correctness (Yanıt Doğruluğu)

**Ne Ölçer?**
Üretilen yanıtın ground truth (ideal yanıt) ile ne kadar uyumlu olduğunu ölçer.

**Formül:**
```
Answer Correctness = (Semantic Similarity + Factual Overlap) / 2
```

**Değerlendirme Yöntemi:**
1. Yanıt ve ground truth semantic embedding'e çevrilir
2. Cosine similarity hesaplanır
3. Anahtar bilgilerin varlığı kontrol edilir
4. İkisinin ortalaması alınır

**Örnek:**
- Ground Truth: "Siparişiniz İstanbul'da, 2 gün içinde teslim edilecek."
- RAG Yanıtı: "Paketiniz İstanbul dağıtım merkezinde, tahmini 1-2 gün içinde elinize ulaşacak."
- Semantic Similarity: 0.85
- Factual Overlap: 0.75
- Answer Correctness = 0.80

**Yüksek Skor İçin:**
- Anahtar bilgileri eksiksiz verin
- Terminolojiyi tutarlı kullanın
- Ground truth kalitesini artırın

**Düşük Skor Sebepleri:**
- Kritik bilgiler eksik
- Farklı terminoloji kullanımı
- Ground truth kalitesi düşük

## Overall Score Hesaplama

```typescript
overallScore = 
  (contextPrecision * 0.15) +
  (contextRecall * 0.15) +
  (faithfulness * 0.25) +
  (answerRelevancy * 0.25) +
  (answerCorrectness * 0.20)
```

### Ağırlıkların Gerekçesi

| Metrik | Ağırlık | Gerekçe |
|--------|---------|---------|
| Faithfulness | %25 | Hallucination en kritik sorun |
| Answer Relevancy | %25 | Müşteri memnuniyeti için önemli |
| Answer Correctness | %20 | Doğruluk kritik |
| Context Precision | %15 | Performans ve kalite dengesi |
| Context Recall | %15 | Kapsamlılık önemli ama tamamlayıcı |

## Skor Yorumlama Tablosu

| Overall Score | Değerlendirme | Aksiyon |
|---------------|---------------|---------|
| 0.90+ | Mükemmel | Modeli koruyun |
| 0.80-0.89 | Çok İyi | Küçük iyileştirmeler yapın |
| 0.70-0.79 | İyi | Belirli alanları geliştirin |
| 0.60-0.69 | Orta | Kapsamlı analiz gerekli |
| 0.50-0.59 | Zayıf | Ciddi iyileştirmeler gerekli |
| <0.50 | Kritik | Acil müdahale gerekli |

## İyileştirme Stratejileri

### Düşük Faithfulness (< 0.70)

1. **Prompt Müdahalesi:**
   ```
   "Sadece verilen bilgilere dayanarak yanıt ver. 
   Emin olmadığın konularda 'Bu bilgiye sahip değilim' de."
   ```

2. **Temperature Ayarı:**
   - 0.3 veya daha düşük kullanın

3. **Context Kalitesi:**
   - Knowledge base'i güncelleyin
   - Daha fazla kaynak ekleyin

### Düşük Context Precision (< 0.60)

1. **Semantic Search Optimizasyonu:**
   - Similarity threshold'u artırın (0.75+)
   - Max results sayısını azaltın

2. **Chunk Stratejisi:**
   - Daha küçük chunk boyutları
   - Daha az overlap

3. **Intent Routing:**
   - Query türlerini daha iyi sınıflandırın

### Düşük Answer Relevancy (< 0.60)

1. **Prompt Odaklandırma:**
   ```
   "Müşterinin sorusuna doğrudan ve kısa yanıt ver.
   Alakasız bilgilerden kaçın."
   ```

2. **Context Selection:**
   - En alakalı chunk'ları önceliklendirin

### Düşük Answer Correctness (< 0.60)

1. **Ground Truth Kalitesi:**
   - Ground truth prompt'unu iyileştirin
   - Daha fazla context sağlayın

2. **Sipariş Bilgisi:**
   - Order lookup'ı güçlendirin
   - Eksik bilgileri tamamlayın

## Metrik Karşılaştırma Örneği

```
Run: Haftalık Değerlendirme
Date: 2024-01-15
Samples: 50

Metrics:
┌─────────────────────┬───────┬──────────┐
│ Metric              │ Score │ Trend    │
├─────────────────────┼───────┼──────────┤
│ Context Precision   │ 0.78  │ ↑ +0.05  │
│ Context Recall      │ 0.72  │ → 0.00   │
│ Faithfulness        │ 0.85  │ ↑ +0.03  │
│ Answer Relevancy    │ 0.82  │ ↓ -0.02  │
│ Answer Correctness  │ 0.75  │ ↑ +0.04  │
├─────────────────────┼───────┼──────────┤
│ Overall Score       │ 0.79  │ ↑ +0.02  │
└─────────────────────┴───────┴──────────┘

Recommendation: Good performance. 
Focus on improving Context Recall.
```

## İlgili Dökümanlar

- [RAGAS Overview](./README.md)
- [Evaluation Usage Guide](./usage.md)
- [API Documentation](./api.md)
