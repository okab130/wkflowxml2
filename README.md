# ワークフロー承認システム パイロット版

React Flow を使用した業務承認フロー（動的フォーム生成方式）

## 📋 概要

- **方式**: 動的フォーム生成（JSON定義ベース）
- **フロー**: React Flow でビジュアル定義
- **データベース**: PostgreSQL + JSONB
- **バックエンド**: Node.js + Express
- **フロントエンド**: React + Vite + TailwindCSS

## 🗄️ データベース構成

### 接続情報
- **ホスト**: localhost
- **ポート**: 5432
- **DB名**: postgres
- **ユーザー**: postgres
- **パスワード**: pass
- **スキーマ**: wkflowxml2

### テーブル構成
- `users` - ユーザー情報
- `workflows` - ワークフロー定義
- `form_definitions` - フォーム定義（JSON）
- `workflow_instances` - ワークフローインスタンス
- `form_data` - フォームデータ（JSONB）
- `approval_tasks` - 承認タスク
- `approval_history` - 承認履歴

## 🚀 セットアップ

### 1. データベースセットアップ

```bash
# PostgreSQL Dockerコンテナが起動していることを確認
docker ps | grep db

# データベーススキーマとサンプルデータ作成
npm run db:setup
```

### 2. 依存関係インストール

```bash
# ルートディレクトリの依存関係
npm install

# フロントエンドの依存関係
cd frontend
npm install
cd ..
```

### 3. アプリケーション起動

```bash
# バックエンドとフロントエンドを同時起動
npm run dev
```

または個別起動:

```bash
# バックエンド（ポート3001）
npm run server

# フロントエンド（ポート5173）
npm run client
```

## 🌐 アクセス

- **フロントエンド**: http://localhost:5173
- **バックエンドAPI**: http://localhost:3001/api

## 👥 サンプルユーザー

| ユーザー名 | 氏名 | 役割 | 部署 |
|-----------|------|------|------|
| yamada | 山田太郎 | user | 営業部 |
| suzuki | 鈴木一郎 | manager | 営業部 |
| tanaka | 田中花子 | director | 営業部 |

## 📝 サンプルワークフロー

### 備品購入承認フロー

**フロー構成:**
```
開始 → 申請 → 金額判定
         ├→ ≤50,000円 → 課長承認 → 完了
         ├→ ≤300,000円 → 部長承認 → 完了
         └→ >300,000円 → 役員承認 → 完了
```

**フォーム項目:**
- 申請タイトル（テキスト）
- 部署（セレクト）
- 合計金額（数値）
- 購入明細（テーブル）
  - 品名
  - 数量
  - 単価
- 購入理由（テキストエリア）
- 見積書添付（ファイル）

## 🎯 主な機能

### 1. 動的フォーム生成
JSON定義から自動でフォームを生成
- テキスト、数値、セレクト、テキストエリア
- テーブル（明細入力）
- ファイルアップロード対応

### 2. 条件分岐承認ルート
フォーム入力値に基づいて承認ルートを自動決定

### 3. ダッシュボード
- 統計表示
- 最近の申請一覧
- クイックアクション

### 4. 申請画面
- ワークフロー選択
- 動的フォーム入力
- バリデーション

### 5. 承認画面
- 承認タスク一覧
- 申請内容表示（読み取り専用）
- 承認履歴タイムライン
- 承認/却下アクション

### 6. マイ申請一覧
- ステータスフィルター
- 申請履歴表示

## 🏗️ プロジェクト構造

```
wkflowxml2/
├── backend/
│   ├── db.js              # DB接続
│   ├── server.js          # Express サーバー
│   └── setup-db.js        # DB初期化スクリプト
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── DynamicFormRenderer.jsx  # 動的フォーム
│   │   ├── pages/
│   │   │   ├── DashboardPage.jsx       # ダッシュボード
│   │   │   ├── ApplicationPage.jsx     # 申請画面
│   │   │   ├── ApprovalPage.jsx        # 承認画面
│   │   │   └── MyApplicationsPage.jsx  # マイ申請
│   │   ├── services/
│   │   │   └── api.js                  # API通信
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── .env
└── package.json
```

## 📡 API エンドポイント

### ユーザー
- `GET /api/users` - ユーザー一覧
- `GET /api/users/:id` - ユーザー詳細

### ワークフロー定義
- `GET /api/workflows` - ワークフロー一覧
- `GET /api/workflows/:id` - ワークフロー詳細
- `POST /api/workflows` - ワークフロー作成

### フォーム定義
- `GET /api/forms` - フォーム一覧
- `GET /api/forms/:formId` - フォーム詳細

### ワークフローインスタンス
- `GET /api/instances` - インスタンス一覧
- `GET /api/instances/:id` - インスタンス詳細
- `POST /api/instances` - インスタンス作成（申請）

### 承認タスク
- `GET /api/tasks` - タスク一覧
- `POST /api/tasks/:id/approve` - 承認
- `POST /api/tasks/:id/reject` - 却下

### ヘルスチェック
- `GET /api/health` - サーバー状態確認

## 🔧 カスタマイズ

### 新しいフォーム定義を追加

```sql
INSERT INTO wkflowxml2.form_definitions (form_id, name, description, schema_json)
VALUES (
  'my_custom_form',
  'カスタムフォーム',
  '説明',
  '{
    "form_id": "my_custom_form",
    "name": "カスタムフォーム",
    "fields": [
      {
        "id": "field1",
        "type": "text",
        "label": "項目1",
        "required": true
      }
    ]
  }'::jsonb
);
```

### 新しいワークフローを追加

React Flow エディタで作成するか、直接DBに挿入:

```sql
INSERT INTO wkflowxml2.workflows (name, description, definition_json, status, created_by)
VALUES (
  'マイワークフロー',
  '説明',
  '{"nodes": [...], "edges": [...]}'::jsonb,
  'active',
  1
);
```

## 🐛 トラブルシューティング

### データベース接続エラー
```bash
# Dockerコンテナ確認
docker ps | grep db

# コンテナ起動
docker start db
```

### ポートが使用中
```bash
# ポート確認
netstat -ano | findstr :3001
netstat -ano | findstr :5173

# プロセス終了
Stop-Process -Id <PID>
```

## 📈 次のステップ

1. **Flow Editorの実装** - React Flowでビジュアルにフロー作成
2. **ファイルアップロード** - 添付ファイルの実装
3. **通知機能** - メール・Slack通知
4. **ユーザー認証** - ログイン機能
5. **権限管理** - ロールベースアクセス制御
6. **監査ログ** - 詳細な操作履歴
7. **レポート機能** - 統計・分析

## 📄 ライセンス

MIT
