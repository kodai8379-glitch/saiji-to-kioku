# 「歳時と記憶」Vercel 無料公開（Hobby 枠）手順書

維持費 0 円を基本とし、Next.js の静的生成（全ページ＋動的 OGP）と `/api/feedback` を Vercel Hobby 枠で公開する手順です。

---

## 1. GitHub リポジトリへプッシュ

```bash
git init
git add .
git commit -m "Initial release: 歳時と記憶 (709 customs)"
# GitHub でリポジトリを作成し、origin を設定して push
git branch -M main
git push -u origin main
```

---

## 2. Vercel でインポート＆デプロイ（無料 Hobby 枠）

1. [Vercel](https://vercel.com/) に GitHub アカウントでログインします。
2. **Add New → Project** から対象リポジトリを選択します。
3. **Framework Preset** は自動検出の `Next.js` のままにします。
4. **Environment Variables** に以下を設定します（最初は未設定でも動きますが、`NEXT_PUBLIC_SITE_URL` はデプロイ後または同時に設定してください）：
   - `NEXT_PUBLIC_SITE_URL`: 発行された URL（例: `https://saiji-kioku.vercel.app`）
   - `FEEDBACK_WEBHOOK_URL`: Discord または Slack の Webhook URL（情報提供・訂正依頼を受信したい場合）
   - メールで受けたい場合は代わりに `RESEND_API_KEY` と `FEEDBACK_TO_EMAIL` を設定します。
5. **Deploy** をクリックします。

---

## 3. 公開後の確認チェックリスト

デプロイ完了後、以下にアクセスして正常動作を確認してください：

1. `https://<あなたのドメイン>/`
   - 初期表示が「深掘り・文献解釈 (159)」で開くこと
   - 検索欄に「貝掛音頭」などを入力すると全 709 件から横断検索されること
2. `https://<あなたのドメイン>/sources#policy`
   - 出典カタログと免責・著作権・訂正依頼・プライバシー方針が表示されること
3. `https://<あなたのドメイン>/sitemap.xml` および `https://<あなたのドメイン>/robots.txt`
   - `NEXT_PUBLIC_SITE_URL` を使った正しい URL が出力されること
4. `https://<あなたのドメイン>/opengraph-image`
   - SNS シェア用の OGP 画像が生成されること
5. 任意の風習ページの「情報提供・修正依頼を送る」からテスト送信し、設定した Discord / Slack / メールに届くこと

---

## 4. 季節ごとのデータ更新（維持費 0 円運用）

- 四半期ごとに手元または GitHub Actions（`.github/workflows/seasonal-refresh.yml`）で `npm run enrich:data` を実行すると、Wikipedia 実測 PV や J-STAGE / NDL 書誌が最新化されます。
- NDL 個人送信や市販書籍で調べた新しい風習を追加したい場合は、`editorial-inbox/customs-to-add.csv` に追記して `npm run import:editorial` を実行し、`git push` するだけで自動再デプロイされます。
