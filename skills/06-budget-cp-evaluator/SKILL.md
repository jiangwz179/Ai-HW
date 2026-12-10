---
name: budget-cp-evaluator
description: 依餐點價格、預算上限與本週已花費，計算 0–100 分的 CP 值分數並給出本週餐費燈號（綠燈安全／黃燈提醒／紅燈超支）。當推薦卡片需要顯示 CP 值預算標籤或餐費提醒時使用。
---

# Skill 06：外食預算與 CP 值評估器（budget-cp-evaluator）

- 負責組員：M11555002 江宛臻（營養識讀與預算資料模組）
- 檔案路徑：`skills/06-budget-cp-evaluator/SKILL.md`

## 目標與理論
對齊主力客群（單餐 100–200 元預算）對價格與 CP 值的首要考量。
- 日常飲食決策行為研究（Wansink & Sobal, 2007）

## 輸入規格
```json
{
  "price": 115,
  "budget_max": 150,
  "weekly_spent": 620,
  "nutrition": { "calories": 680, "protein_g": 32 }
}
```
- `weekly_spent` 存在瀏覽器 `localStorage`（本週已花餐費）。
- `nutrition` 來自 Skill 05，用來評估營養密度。

## 處理邏輯
1. **CP 值分數 `cp_score`（0–100）**：綜合三項
   - 價格：越低於 `budget_max` 越加分
   - 份量：熱量是否足以當一餐
   - 營養密度：蛋白質、蔬菜是否充足
2. **省下金額**：`budget_max - price`（小於 0 代表超出預算）。
3. **本週餐費燈號 `budget_status`**（以每週預算 = `budget_max` × 7 為基準）：
   - 已花 + 本餐 ≤ 70%：「綠燈安全」
   - 70%–100%：「黃燈提醒」
   - 超過 100%：「紅燈超支」
4. 產生 1 句 `budget_note`，語氣正向，說明省下多少或提醒控制。
5. 使用者選定餐點後，把 `price` 加進 `localStorage` 的 `weekly_spent`。

## 輸出規格
```json
{
  "cp_score": 92,
  "budget_status": "綠燈安全",
  "budget_note": "比預算上限省下 35 元，本週餐費控制良好"
}
```

## 串接關係
- 上游：Skill 02 `budget_max`、Skill 05 `nutrition`
- 下游：推薦卡片上的 CP 值預算標籤；結果寫入總 JSON 的 `recommendations[].cp_score`
