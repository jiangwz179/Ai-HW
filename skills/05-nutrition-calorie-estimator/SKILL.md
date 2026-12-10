---
name: nutrition-calorie-estimator
description: 估算台灣外食餐點的熱量與三大營養素（碳水、蛋白質、脂肪），並標示營養缺口與一句補足建議。當系統拿到推薦或選定的餐點名稱與主要食材、需要顯示熱量估算條或營養資訊時使用。
---

# Skill 05：餐點營養與熱量估算器（nutrition-calorie-estimator）

- 負責組員：M11555002 江宛臻（營養識讀與預算資料模組）
- 檔案路徑：`skills/05-nutrition-calorie-estimator/SKILL.md`

## 目標與理論
回應外食族對卡路里與健康控管的需求，把餐點轉成直觀的營養識讀資訊。
- 食物計算（Min et al., 2019）
- 健康飲食輕推實證（Arno & Thomas, 2016）

## 輸入規格
```json
{
  "name": "蒜泥白肉便當",
  "ingredients": ["豬肉", "白飯", "高麗菜", "滷蛋"]
}
```

## 處理邏輯
1. 依「台灣外食一般份量」估算整份餐點的總熱量（kcal）。
2. 估算三大營養素：碳水 `carbs_g`、蛋白質 `protein_g`、脂肪 `fat_g`（單位：公克，取整數）。
3. 對照國健署「我的餐盤」，找出最明顯的營養缺口（例如蔬菜不足、蛋白質偏低、油脂偏高）。
4. 產生 **1 句** 具體、正向的補足建議，寫在 `gap_note`（30 字以內，不用恐嚇字眼）。
5. 數值皆為估算，前端顯示時需加註「估算值僅供參考」。

## 輸出規格
```json
{
  "nutrition": {
    "calories": 680,
    "carbs_g": 75,
    "protein_g": 32,
    "fat_g": 24,
    "gap_note": "蔬菜比例偏低，建議搭配無糖茶或加點一份燙青菜"
  }
}
```

## 串接關係
- 上游：Skill 03 `shortlisted_items`（餐點名稱）與 Skill 01 `menu_items`（食材）
- 下游：Skill 04 用營養評估排序；Skill 06 用營養密度算 CP 值；結果寫入總 JSON 的 `recommendations[].nutrition`
