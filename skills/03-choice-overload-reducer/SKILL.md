---
name: choice-overload-reducer
description: 解決外食族 84.2% 選擇困難，依據選擇過載理論（Iyengar & Lepper, 2000; Chernev et al., 2015）與決策疲勞理論（Pignatiello et al., 2020），剔除違反忌口與超支餐點，並將大量候選菜單強制收斂至最佳認知負荷範圍（恰好 3 道餐點），對應「高CP值」、「營養均衡」、「療癒/快速」三大維度並附上 20 字以內精簡理由。
---

# Skill 03：選擇過載收斂器（choice-overload-reducer）

* **檔案路徑**：`skills/03-choice-overload-reducer/SKILL.md`
* **負責組員**：D11555006 陳儷方（決策減負與數位輕推模組）
* **上游串接**：Skill 01（`menu-photo-analyzer`）、Skill 02（`voice-mood-extractor`）
* **下游串接**：Skill 04（`digital-nudge-ranker`）、Skill 05（`nutrition-calorie-estimator`）、Skill 06（`budget-cp-evaluator`）

---

## 1. 目標與學術理論依據
1. **選擇過載理論（Choice Overload Theory; Iyengar & Lepper, 2000; Chernev et al., 2015）**：當選項數量超出人類工作記憶的最佳處理容量時，會引發認知超載、決策延遲甚至放棄選擇。本 Skill 將繁雜的外食菜單壓縮至最佳認知負荷範圍（恰好 **3 項**）。
2. **決策疲勞模型（Decision Fatigue; Pignatiello et al., 2020）**：透過結構化的三維度正交分類（「高CP值」、「營養均衡」、「療癒/快速」），降低重複比較屬性所耗費的心智資源，解決前期問卷中 84.2% 外食族的選餐困難。

---

## 2. 輸入規格（Input Contract）

接收來自上游 `input_context` 的 JSON 欄位：

```json
{
  "menu_items": [
    {
      "name": "蒜泥白肉便當",
      "price": 115,
      "ingredients": ["豬肉", "白飯", "高麗菜", "滷蛋"]
    }
  ],
  "mood": "疲憊想喝熱湯",
  "budget_min": 100,
  "budget_max": 160,
  "dietary_restrictions": ["不吃辣", "不吃牛"]
}
```

| 欄位名稱 | 型別 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `menu_items` | `Array<Object>` | 是 | 來自 Skill 01 辨識的候選餐點清單（含 `name`、`price`、`ingredients`）。 |
| `mood` | `String` | 是 | 來自 Skill 02 萃取的當下生理或情緒狀態（如「疲憊想喝熱湯」）。 |
| `budget_min` | `Number` | 否 | 單餐預算下限（新台幣，預設 `100`）。 |
| `budget_max` | `Number` | 是 | 單餐預算上限（新台幣，預設 `200`）。 |
| `dietary_restrictions` | `Array<String>` | 是 | 忌口與過敏原清單（如 `["不吃辣", "不吃牛"]`）。 |

---

## 3. 處理邏輯與執行步驟（Processing Logic）

### Step 1：硬性條件過濾（Hard Constraint Filtering）
1. **忌口絕對排除**：比對餐點名稱 `name` 與主要食材 `ingredients`，凡觸及 `dietary_restrictions`（如辣、牛、海鮮、炸物等）之餐點**一律剔除**，在任何情況下皆不可違反。
2. **預算上限過濾**：剔除 `price > budget_max` 的餐點（若 `price` 為 `null`，則依台灣常見同類外食均價推估後再行比對）。
3. **邊界防呆機制（Fallback）**：若經上述過濾後，合格餐點不足 3 道，系統自動將 `budget_max` 放寬 **20%**（仍嚴格遵守 `dietary_restrictions`），從價格由低至高補足至少 3 道候選餐點，確保最終仍能提供有效選擇。

### Step 2：三維度正交收斂（Orthogonal 3-Item Convergence）
從合格餐點池中，強制選出**恰好 3 道不重複**的餐點，分別對應以下三個互補決策維度：
1. **`高CP值`**：挑選預算區間內價格最親民、且食材種類豐富（飽足感高）的餐點。
2. **`營養均衡`**：挑選具備優質蛋白質（如魚類、雞胸、豆腐、蛋）與足量蔬菜纖維、烹調較清爽的餐點。
3. **`療癒/快速`**：依據 `mood` 欄位動態匹配（例如情緒為疲憊或想喝熱湯時，優先挑選湯麵、燉湯或鍋物；趕時間時優先挑選便當或丼飯）。

### Step 3：精簡理由生成規範（Micro-Rationale Constraint）
* 每道餐點必須附上 `short_reason`（精簡推薦理由）。
* **字數嚴格限制**：每則 `short_reason` 必須控制在 **20 個中文字以內**（含標點符號），直擊該維度的核心優勢，避免長篇大論造成二次閱讀疲勞。

---

## 4. 輸出規格（Output Contract）

嚴格遵守全系統統一 JSON 資料流格式，輸出 `shortlisted_items` 陣列（長度固定為 3）：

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
  ]
}
```
