---
name: menu-photo-analyzer
description: 從菜單或餐點照片辨識菜名、價格與主要食材，整理成候選餐點清單，供後續篩選及營養估算使用。
---

# Skill 01：菜單照片辨識器（menu-photo-analyzer）

- **檔案路徑：** `skills/01-menu-photo-analyzer/SKILL.md`
- **負責組員：** D11455002 蕭惠瀞（Skill 01 與 Skill 02 展示整合）
- **上游串接：** 使用者拍攝或上傳的菜單照片，或展示頁的範例菜單
- **下游串接：** [Skill 03（選擇過載收斂器）](../03-choice-overload-reducer/SKILL.md)、[Skill 05（營養與熱量估算器）](../05-nutrition-calorie-estimator/SKILL.md)

---

## 1. 目標與學術理論依據

將菜單影像轉成可篩選的結構化餐點清單。菜名與價格供推薦流程使用，主要食材則提供營養估算所需的資料。相關研究包括食物計算（Min et al., 2019）與影像式食物辨識（Dalakleidi et al., 2022）。[專案參考文獻](../../README.md)

## 2. 輸入與處理方式

1. 讀取使用者拍攝或上傳的菜單或餐點照片。
2. 展示頁有提供 Gemini API 金鑰時，送出影像，取得菜名、價格與主要食材。無法辨識的價格以 `null` 表示。
3. 展示頁未提供金鑰或 API 呼叫失敗時，回傳固定的範例菜單。

## 3. 輸出規格

結果寫入 `input_context.menu_items`。價格以新台幣為單位。

```json
{
  "menu_items": [
    {
      "name": "蒜泥白肉便當",
      "price": 115,
      "ingredients": ["豬肉", "白飯", "高麗菜", "滷蛋"]
    }
  ]
}
```

Skill 03 使用候選餐點清單進行篩選。Skill 05 使用入選餐點對應的主要食材估算營養。

[Skill 01 與 Skill 02 展示原始檔](../../skill1-2-demo.html)
