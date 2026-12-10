[skill_08_tam_feedback_collector.md](https://github.com/user-attachments/files/36173802/skill_08_tam_feedback_collector.md)
---
name: tam-feedback-collector
description: 在使用者選定餐點後觸發低干擾 3 秒 TAM 微回饋評分（認知有用性與認知易用性 1–5 分），將紀錄寫入 localStorage，計算累計平均滿意度並標記高分餐點為正向偏好供下次推薦加權參考。當使用者完成選餐並提交微回饋表單時啟用。
---

# Skill 08: TAM Feedback Collector (TAM 微回饋與偏好學習器)

## 1. 目標與理論依據
- **所屬模組**：行為反思與成效評估模組（Behavioral Reflection & Evaluation Module）
- **核心目標**：在低認知負荷、不打斷用餐體驗的前提下，透過 3 秒微回饋收集系統有用性與易用性實證數據，並累積個人化正向偏好紀錄。
- **理論支柱**：科技接受模式（Technology Acceptance Model, TAM; Davis, 1989）之「認知有用性（Perceived Usefulness）」與「認知易用性（Perceived Ease of Use）」雙構面。

## 2. 輸入規格 (Input Contract)
讀取使用者選餐結果與 3 秒微回饋彈窗之評分輸入：

| 欄位名稱 | 型別 | 必填 | 說明 |
| :--- | :--- | :---: | :--- |
| `session_id` | `string` | 是 | 當次決策工作階段唯一識別碼 |
| `selected_item` | `string` | 是 | 使用者最終選定的餐點名稱 |
| `category_tag` | `string` | 否 | 選定餐點所屬標籤（如「高CP值」、「營養均衡」、「快速療癒」） |
| `tam_usefulness` | `number` | 是 | 認知有用性評分，整數 `1`–`5`（衡量「系統是否幫助我更快做出好決定」） |
| `tam_ease_of_use` | `number` | 是 | 認知易用性評分，整數 `1`–`5`（衡量「操作過程是否直覺、無負擔」） |

## 3. 處理邏輯 (Processing Logic)
1. **欄位驗證與容錯**
   - 確認 `tam_usefulness` 與 `tam_ease_of_use` 皆為 `1` 到 `5` 之間的有效整數。
   - 若使用者直接關閉或跳過彈窗未填寫，則不寫入無效評分，保留既有多筆歷史紀錄。
2. **寫入 `localStorage` 紀錄**
   - 讀取 `localStorage` 中既有紀錄（鍵名：`shiguang_tam_records`），將本次 `{ session_id, selected_item, category_tag, tam_usefulness, tam_ease_of_use, timestamp }` 附加至陣列中。
   - 同步更新全系統 JSON 資料流 `reflection` 區塊內的 `tam_usefulness` 與 `tam_ease_of_use` 欄位。
3. **計算累計平均滿意度**
   - `total_sessions`：累計有效完成評估的總次數。
   - `avg_usefulness`：所有紀錄之 `tam_usefulness` 算術平均數，四捨五入至小數點後第 1 位。
   - `avg_ease_of_use`：所有紀錄之 `tam_ease_of_use` 算術平均數，四捨五入至小數點後第 1 位。
4. **正向偏好學習標記**
   - 當 `tam_usefulness >= 4` 且 `tam_ease_of_use >= 4` 時，將該 `selected_item` 與其 `category_tag` 寫入正向偏好清單（鍵名：`shiguang_positive_preferences`），供後續推薦模組（Skill 03 / Skill 04）進行排序加權。

## 4. 輸出規格 (Output Contract)
輸出彙整後的評估結果 JSON 供「我的食光儀表板」即時渲染統計卡片：

```json
{
  "saved": true,
  "avg_usefulness": 4.8,
  "avg_ease_of_use": 4.9,
  "total_sessions": 12
}
```
