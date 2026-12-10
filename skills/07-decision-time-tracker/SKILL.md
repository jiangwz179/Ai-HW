[skill_07_decision_time_tracker.md](https://github.com/user-attachments/files/36173652/skill_07_decision_time_tracker.md)
---
name: decision-time-tracker
description: 計算使用者從開啟點餐流程到點擊選定餐點的實際決策秒數，對比基準線 15 分鐘（900 秒）計算省下時間，並生成正向省時反思回饋。當使用者點擊「就吃這個！」選定餐點，或進入「我的食光儀表板」反思閉環階段時啟用。
---

# Skill 07: Decision Time Tracker (決策耗時追蹤與省時反思器)

## 1. 目標與理論依據
- **所屬模組**：行為反思與成效評估模組（Behavioral Reflection & Evaluation Module）
- **核心目標**：量化系統在改善點餐耗時痛點（前期調查顯示 94.7% 使用者每次點餐耗時 5–30 分鐘）上的實際省時成效，提供即時正向行為回饋。
- **理論支柱**：決策疲勞時間成本模型（Pignatiello et al., 2020）與健康飲食行為助推實證（Arno & Thomas, 2016）。

## 2. 輸入規格 (Input Contract)
讀取系統統一 JSON 資料流中的時間戳記與選定餐點資訊：

| 欄位名稱 | 型別 | 必填 | 說明 |
| :--- | :--- | :---: | :--- |
| `session_id` | `string` | 是 | 當次決策工作階段唯一識別碼 |
| `start_timestamp` | `number` | 是 | 進入「今日食光導覽員」或啟動選餐流程的 Unix 毫秒時間戳記 |
| `select_timestamp` | `number` | 是 | 點擊推薦卡片「就吃這個！」按鈕的 Unix 毫秒時間戳記 |
| `selected_item` | `string` | 是 | 使用者最終選定的餐點名稱 |

## 3. 處理邏輯 (Processing Logic)
1. **計算實際決策秒數 (`decision_seconds`)**
   - 公式：`Math.max(1, Math.round((select_timestamp - start_timestamp) / 1000))`
   - 最小顯示為 `1` 秒，避免極短操作產生 `0` 秒或負值異常。
2. **計算省下時間 (`time_saved_minutes`)**
   - 以問卷耗時 5–30 分鐘之中位數 **15 分鐘（900 秒）** 作為基準線：
   - 公式：`Math.max(0, Number(((900 - decision_seconds) / 60).toFixed(1)))`
   - 若 `decision_seconds` 超過 900 秒，則 `time_saved_minutes` 設為 `0`。
3. **生成正向省時反思文案 (`reflection_message`)**
   - `decision_seconds <= 60`：強調極速對抗決策疲勞（例：「本次僅花 `{decision_seconds}` 秒完成決定，成功對抗決策疲勞！」）。
   - `60 < decision_seconds <= 300`：肯定有效縮短猶豫時間（例：「本次花費 `{decision_seconds}` 秒選定餐點，比過去平均省下 `{time_saved_minutes}` 分鐘！」）。
   - `decision_seconds > 300`：給予溫和鼓勵，避免時間焦慮（例：「已為你鎖定理想餐點，輕鬆完成本餐決策！」）。
4. **資料持久化與儀表板串接**
   - 將運算結果寫入當次 `reflection` 物件，並同步存入瀏覽器 `localStorage`（鍵名：`shiguang_sessions`），供「我的食光儀表板」繪製省時對比圖表。

## 4. 輸出規格 (Output Contract)
輸出符合系統 JSON 資料流 `reflection` 區塊規範之物件：

```json
{
  "selected_item": "蒜泥白肉便當",
  "decision_seconds": 28,
  "time_saved_minutes": 14.5,
  "reflection_message": "本次僅花 28 秒完成決定，成功對抗決策疲勞！"
}
```
