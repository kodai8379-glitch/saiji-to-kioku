# 「歳時と記憶」Vercel 無料公開（Hobby 枠）手順書

維持費 0 円を基本とし、Next.js の静的生成（全 12,109 件の風習ページ・`/glossary`・`/zokushin`＋動的 OGP）と `/api/feedback` を Vercel Hobby 枠で公開する手順です。

---

## 1. GitHub リポジトリへプッシュ

```bash
git add .
git commit -m "chore: prepare public release (12,109 customs + glossary + zokushin)"
git push -u origin main
```

---

## 2. Vercel でインポート＆デプロイ（無料 Hobby 枠）

1. [Vercel](https://vercel.com/) に GitHub アカウントでログインします。
2. **Add New → Project** から対象リポジトリを選択します。
3. **Framework Preset** は自動検出の `Next.js` のままにします。
4. **Environment Variables** に以下を設定します（最初は未設定でも動きますが、`NEXT_PUBLIC_SITE_URL` とフィードバック通知先は公開時に設定してください）：
   - `NEXT_PUBLIC_SITE_URL`: 発行された URL（例: `https://saiji-kioku.vercel.app`）
   - `FEEDBACK_WEBHOOK_URL`: Discord または Slack の Incoming Webhook URL（情報提供・訂正依頼を受信する場合）
   - メールで受けたい場合は代わりに `RESEND_API_KEY`、`FEEDBACK_TO_EMAIL`、`FEEDBACK_FROM_EMAIL`（任意）を設定します。
5. **Deploy** をクリックします。

---

## 3. 公開後の確認チェックリスト

デプロイ完了後、以下にアクセスして正常動作を確認してください：

1. `https://<あなたのドメイン>/`
   - 初期表示が「特集・編集部収録」で開き、`/data/customs-index.json`（軽量コンパクト形式）が読み込まれ、全 **12,109件** から横断検索できること
2. `https://<あなたのドメイン>/glossary` および `/zokushin`
   - 歴博『民俗語彙データベース』（**35,235語**）および『俗信データベース』（**48,005件**）が分類・編別・都道府県・50音・フリーワードで検索できること
3. `https://<あなたのドメイン>/sources#policy`
   - 出典カタログと「検証状況つきアーカイブ」の免責・推定（非公式）方針が表示されること
4. `https://<あなたのドメイン>/sitemap.xml` および `https://<あなたのドメイン>/robots.txt`
   - `sitemap.xml` に index 対象ページ（特集108件＋精査済みeditorial＋主要一覧ページ）のみが出力されること
   - `robots.txt` で `/customs/` がブロックされておらず、未精査・スタブページには HTML の `<meta name="robots" content="noindex, follow">` が出力されること
5. `https://<あなたのドメイン>/api/feedback`
   - `GET /api/feedback` で `configured.webhook` / `configured.resend` の設定状態（true/false）が確認できること
   - 任意の風習ページの「情報提供・修正依頼を送る」からテスト送信し、`200 OK` と設定した Discord / Slack / メールへの着信を確認すること

---

## 4. 季節ごとのデータ更新（維持費 0 円運用）

- 四半期ごとに手元または GitHub Actions（`.github/workflows/seasonal-refresh.yml`）で `npm run enrich:data` を実行すると、Wikipedia 実測 PV や J-STAGE / NDL 書誌が最新化されます。
- 新しい風習を追加したい場合は、`editorial-inbox/customs-to-add.csv` に追記して `npm run import:editorial` を実行し、`git push` するだけで自動再デプロイされます。
