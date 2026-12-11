---
name: digital-nudge-ranker
description: 在不剝奪選擇自由前提下，依據輕推理論（Thaler & Sunstein, 2008）與數位輕推架構（Weinmann et al., 2016），結合 Skill 03 收斂清單與 Skill 05 營養評估，將最營養均衡的餐點排在首位（rank: 1）並賦予溫和正向標籤（如「今日營養加分」），同時保留第 2、3 名維持使用者自主權。
---

# Skill 04：數位輕推排序器（digital-nudge-ranker）

* **檔案路徑**：`skills/04-digital-nudge-ranker/SKILL.md`
* **負責組員**：D11555006 陳儷方（決策減負與數位輕推模組）
* **上游串接**：Skill 03（`choice-overload-reducer`）、Skill 05（`nutrition-calorie-estimator`）
* **下游串接**：Web App 前端推薦卡片渲染、Skill 07（`decision-time-tracker`）

---

## 1. 目標與學術理論依據
1. **自由家長制與輕推理論（Libertarian Paternalism & Nudge Theory; Thaler & Sunstein, 2008）**：透過調整「選擇架構（Choice Architecture）」而非強制禁止選項，引導人們做出對自身健康與長期福祉更有益的決定，同時完整保留「選擇退出的自由」。
2. **數位輕推策略（Digital Nudging; Weinmann et al., 2016）**：在數位介面中善用**預設效應（Default / Primacy Effect）**與**正向框架（Positive Framing）**，將健康選項置於視覺首選位置並搭配正向鼓勵徽章，避免使用引發罪惡感或反抗心理的負面恐嚇字眼。

---

## 2. 輸入規格（Input Contract）

接收來自 Skill 03 的 `shortlisted_items`（3 道收斂餐點）與 Skill 05 的初步營養評估結果：

```json
{
  "shortlisted_items": [
    {
      "name": "蒜泥白肉便當",
      "price": 115,
      "category_tag": "高CP值",
      "short_reason": "份量足有肉有菜，價格最親民"
    },
    {
      "name": "清蒸鱸魚健康餐盒",
      "price": 155,
      "category_tag": "營養均衡",
      "short_reason": "優質蛋白搭時蔬，清爽低負擔"
    },
    {
      "name": "味噌豆腐鮮魚湯麵",
      "price": 130,
      "category_tag": "療癒/快速",
      "short_reason": "熱湯暖胃又快速，最適合疲憊時"
    }
  ],
  "nutrition_assessments": [
    { "name": "清蒸鱸魚健康餐盒", "calories": 540, "protein_g": 36, "veggie_level": 3 },
    { "name": "味噌豆腐鮮魚湯麵", "calories": 580, "protein_g": 26, "veggie_level": 2 },
    { "name": "蒜泥白肉便當", "calories": 690, "protein_g": 28, "veggie_level": 2 }
  ]
}
```

---

## 3. 處理邏輯與執行步驟（Processing Logic）

### Step 1：健康均衡權重評估（Health Balance Scoring）
綜合 Skill 05 提供的熱量與三大營養素指標，計算每道餐點的健康均衡綜合分數：
* **蛋白質密度指標**：優質蛋白質含量越高給分越高（避免純澱粉空熱量）。
* **蔬菜膳食纖維指標**：含足量深綠色蔬菜或高纖配菜者加分。
* **熱量適中度**：單餐總熱量落於 `500–650 kcal` 區間者給予最高適中分，過油或高鈉餐點得分較低。

### Step 2：預設排序置頂（Primacy Position Nudging）
* 將健康均衡綜合分數最高（或具備 `營養均衡` 標籤）的餐點排列於第一位（`rank: 1`），利用人眼視覺掃描的首位效應提升健康選擇採納率。
* **完整保留第 2、3 名（`rank: 2`、`rank: 3`）**：將「高CP值」與「療癒/快速」選項保留於後續順位，確保使用者在預算吃緊或情緒疲憊時，依然擁有完全自主的選擇權。

### Step 3：正向語言框架與徽章賦予（Positive Framing & Badges）
* 為 `rank: 1` 賦予溫和正向的視覺引導徽章 `nudge_badge`（例如：**「今日營養加分」**）與正向生理效益說明 `nudge_reason`（例如：「均衡蛋白質與蔬菜，下午較不易昏沉」）。
* 為 `rank: 2`、`rank: 3` 賦予肯定性的輔助徽章（如：「荷包友善之選」、「暖心舒壓備案」）。
* **語言禁忌規範**：嚴禁出現「高熱量警告」、「吃了會變胖」、「不健康」等負面恐嚇或道德批判字眼。

---

## 4. 輸出規格（Output Contract）

嚴格遵守全系統統一 JSON 資料流格式，輸出 `ranked_recommendations` 陣列（可直接整合進全域 `recommendations` 物件）：

```json
{
  "ranked_recommendations": [
    {
      "rank": 1,
      "name": "清蒸鱸魚健康餐盒",
      "nudge_badge": "今日營養加分",
      "nudge_reason": "均衡蛋白質與蔬菜，下午較不易昏沉"
    },
    {
      "rank": 2,
      "name": "蒜泥白肉便當",
      "nudge_badge": "荷包友善之選",
      "nudge_reason": "份量足有肉有菜，兼顧飽足與預算"
    },
    {
      "rank": 3,
      "name": "味噌豆腐鮮魚湯麵",
      "nudge_badge": "暖心舒壓備案",
      "nudge_reason": "熱湯暖胃又快速，保留您的自由選擇權"
    }
  ]
}
```
