# TuxPhone Installer

[Deutsch](README.md) · [English](README.en.md) · [Français](README.fr.md) · [Italiano](README.it.md) · [Español](README.es.md) · [Nederlands](README.nl.md) · [Português](README.pt.md) · 日本語

[Tuxphone](https://github.com/LiohMoeller/Tuxphone/blob/main/README.ja.md)

> [!WARNING]
> OnePlus 6とPixel 3a向けのアルファ版です（6TとXLは対象外）。外部にデータをバックアップし、復旧用イメージを用意してください。 **端末の全データが消去されます。機種とFastbootメニューを確認してください。** ロック解除でも全データが消去されます。事前にバックアップしてください。 失敗すると起動できなくなるおそれがあります。不明な点があれば中止してください。

## 端末の機種

| 機種一覧 | Android | SoC | Installer |
| --- | --- | --- | --- |
| OnePlus 6 | enchilada | sdm845 | Alpha |
| Google Pixel 3a | sargo | sdm670 | Alpha |
| Fairphone 5 | fp5 | sc7280 | 対応予定 |
| SHIFTphone 8 | otter | sc7280 | 対応予定 |

対応予定の機種には、承認済みのインストールパッケージがまだありません。

## [ダウンロードとチェックサム](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest)

[Linux AppImage](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-x86_64.AppImage) · [Debian / Ubuntu DEB](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/tuxphone-installer_amd64.deb) · [Windows EXE](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-Windows-x64.exe) · [macOS Intel ZIP](https://github.com/LiohMoeller/Tuxphone-Installer/releases/latest/download/TuxPhone-Installer-macOS-x64.zip)

コンピューターに **7 GB 以上の空き容量**を確保してください。ADB と Fastboot はインストーラーに含まれています。起動する前に、ダウンロードしたファイルのチェックサムを上記のチェックサムと照合してください。

- **Linux**（64 ビットの Intel または AMD）：AppImage に実行権限を付けて開きます。Debian や Ubuntu では、代わりに DEB パッケージをインストールできます。このとき管理者権限が必要な場合があります。その後、インストーラーは `sudo` を使わず、通常のユーザーとして起動してください。
- **Windows**（64 ビットの Intel または AMD）：ダウンロードした EXE ファイルを開きます。初回起動時に Windows SmartScreen の警告が表示される場合があります。
- **macOS**（Intel Mac）：ZIP ファイルを展開し、アプリを開きます。開発元を確認できないという警告が表示される場合があります。

Windows 版と macOS 版はまだデジタル署名されていません。起動前にチェックサムを念入りに確認してください。

*画面例の端末情報、バージョン、進捗状況は説明用のサンプルです。*

### 1. 端末を接続してください

USBデータケーブルで端末を1台だけ接続します。Androidが動作している場合はUSBデバッグを有効にして端末でアクセスを許可してください。**端末を検出**、続いて **Fastbootで再起動** を選択します。インストーラーが再起動を待って端末を自動的に再検出します。

端末の電源を切り、Fastbootを直接起動することもできます。OnePlus 6は音量アップ＋電源、Pixel 3aは音量ダウン＋電源です。Fastbootメニューが表示されたらUSBケーブルを接続し、**端末を検出** を選択してください。ブートローダーのロック解除だけでは不十分です。接続できない場合はインストーラーが状況に応じた案内を表示します。

![端末を接続してください](docs/installer/ja/1.png)

### 2. 機種を選択

Fastboot · SDM845 · 端末で機種を確認してください。 失敗すると起動できなくなるおそれがあります。不明な点があれば中止してください。

![機種を選択](docs/installer/ja/2.png)

### 3. U-Bootをインストール（初回）

「OnePlus 6」と入力してください。OnePlus 6Tには対応していません。 同じバージョンのU-Bootがインストール済みの場合のみチェックを外してください。準備中は端末に書き込みません。

![U-Bootをインストール（初回）](docs/installer/ja/3.png)

### 4. バージョンを選択

**更新** · 一覧を更新すると最新の対応版が選ばれます。公開日と変更点を確認します。

![バージョンを選択](docs/installer/ja/4.png)

### 5. システムをダウンロード中

**次へ** · パソコンにイメージをダウンロードして検証します。Linux ではユーザーキャッシュまたは一時フォルダーを使います。 USBケーブルを接続したままにしてください。

![システムをダウンロード中](docs/installer/ja/5.png)

### 6. ブートローダーはロックされています

ロック解除でも全データが消去されます。事前にバックアップしてください。 Androidの開発者向けオプションでOEMロック解除を有効にし、UNLOCKと入力して端末で確認してください。 端末の指示に従い、Fastbootに戻ってロック状態を再確認してください。

### 7. インストールの確認

端末の全データが消去されます。機種とFastbootメニューを確認してください。 バージョンと書き込み先スロットを確認します。Fastboot メニューがすべて表示されている場合のみ最終確認を承認し、再起動までケーブルを抜かないでください。

**バックアップと端末の確認が完了しました** → **FLASHと入力** → **インストール内容を確認**

### USB · ADB · Fastboot

Linux では USB アクセス権を、Windows ではドライバーを確認します。接続が途切れる場合は省電力設定も確認してください。

Debian / Ubuntu · `android-sdk-platform-tools-common` · [TLP USB](https://linrunner.de/tlp/settings/usb.html#usb-denylist)

## サポートと画像の出典

[GitHub Issues](https://github.com/LiohMoeller/Tuxphone-Installer/issues) · [VibeOS](tuxphone/CREDITS)

## Node.js 24 · x86-64

```sh
npm ci
npm test
npm start
```

AppImage · DEB · NSIS · macOS Intel → `npm run dist`

[CI](.github/workflows/ci.yml) · [Development (EN)](README.en.md#development) · [UBports Installer](https://github.com/ubports/ubports-installer) · GPL-3.0-or-later
