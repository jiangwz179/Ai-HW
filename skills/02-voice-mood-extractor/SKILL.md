---
name: voice-mood-extractor
description: 從繁體中文語音轉錄或文字輸入擷取用餐情境、預算、忌口與偏好，供後續餐點篩選和 CP 值評估使用。
---

# Skill 02：語音情緒與需求萃取器（voice-mood-extractor）

- **檔案路徑：** `skills/02-voice-mood-extractor/SKILL.md`
- **負責組員：** D11455002 蕭惠瀞（情境語音點餐需求）
- **上游串接：** 使用者的中文語音、手動輸入的文字或展示頁的範例語句
- **下游串接：** [Skill 03（選擇過載收斂器）](../03-choice-overload-reducer/SKILL.md)、[Skill 06（預算與 CP 值評估器）](../06-budget-cp-evaluator/SKILL.md)

---

## 1. 目標與學術理論依據

將口語的用餐需求整理成後續模組可使用的條件。食物選擇動機問卷（FCQ，Steptoe et al., 1995）涵蓋情緒、便利性、價格等動機，提供需求欄位的設計依據。[專案參考文獻](../../README.md)

## 2. 輸入與處理方式

1. 使用瀏覽器的 Web Speech API 將 `zh-TW` 語音轉為文字，也可直接輸入。範例：「今天好累，想喝熱湯，不吃辣，預算 150 元。」
2. 展示頁以關鍵詞判定疲憊療癒、紓壓清爽、快速省時或日常用餐，並擷取目前支援的忌口與偏好。
3. 展示頁將文字中第一組符合規則的兩至三位數當作預算上限。未擷取到金額時，上限為 200 元，下限固定為 100 元。

## 3. 輸出規格

結果寫入 `input_context`，與 [Skill 01](../01-menu-photo-analyzer/SKILL.md) 的 `menu_items` 存在同一個物件。

```json
{
  "mood": "疲憊療癒",
  "budget_min": 100,
  "budget_max": 150,
  "dietary_restrictions": ["不吃辣", "偏好熱湯"]
}
```

Skill 03 使用用餐情境、預算與忌口篩選餐點。Skill 06 使用 `budget_max` 評估餐點是否符合預算。

[Skill 01 與 Skill 02 展示原始檔](../../skill1-2-demo.html)
