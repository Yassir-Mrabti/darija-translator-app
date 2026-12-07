<?php
session_start();

// Handle logout request
if (isset($_GET['logout'])) {
    session_unset();
    session_destroy();
    header('Location: login.php');
    exit;
}

// Block unauthenticated access
if (empty($_SESSION['auth_user']) || empty($_SESSION['auth_pass'])) {
    header('Location: login.php');
    exit;
}

$apiUrl     = 'http://localhost:8080/darija-translator/api/translator/translate';
$apiUser    = $_SESSION['auth_user'];
$apiPass    = $_SESSION['auth_pass'];

$text       = '';
$sourceLang = '';
$result     = null;
$error      = null;

$languages = [
    ''        => 'Auto',
    'English' => 'English',
    'French'  => 'French',
    'Spanish' => 'Spanish',
];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $text       = trim($_POST['text'] ?? '');
    $sourceLang = trim($_POST['sourceLang'] ?? '');

    if ($text === '') {
        $error = 'Type something to translate.';
    } else {
        $payload = ['text' => $text];
        if ($sourceLang !== '') {
            $payload['sourceLang'] = $sourceLang;
        }

        // Send translation request with session Basic Auth credentials
        $ch = curl_init($apiUrl);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPAUTH       => CURLAUTH_BASIC,
            CURLOPT_USERPWD        => "$apiUser:$apiPass",
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Accept: application/json',
            ],
            CURLOPT_POSTFIELDS     => json_encode($payload, JSON_UNESCAPED_UNICODE),
            CURLOPT_TIMEOUT        => 25,
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr  = curl_error($ch);

        if ($curlErr) {
            $error = "Could not connect to WildFly: $curlErr";
        } elseif ($httpCode === 401) {
            // Clear session if credentials are no longer valid
            session_unset();
            session_destroy();
            header('Location: login.php?expired=1');
            exit;
        } elseif ($httpCode >= 200 && $httpCode < 300) {
            $data   = json_decode($response, true);
            $result = $data['translatedText'] ?? '';
        } else {
            $data  = json_decode($response, true);
            $error = "Error $httpCode: " . ($data['message'] ?? 'Request failed.');
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Darija Translator (PHP)</title>
    <style>
        * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
        body {
            margin: 0; min-height: 100vh; display: grid; place-items: center;
            padding: 20px; background: #f4f5f7; color: #111;
        }
        .card {
            width: 100%; max-width: 560px; background: #fff; padding: 28px 30px;
            border-radius: 18px; border: 1px solid #eaecef;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
        }
        .header {
            display: flex; justify-content: space-between; align-items: center;
            gap: 12px; margin-bottom: 22px; padding-bottom: 16px;
            border-bottom: 1px solid #f0f1f3;
        }
        .title-group h1 { font-size: 20px; margin: 0; letter-spacing: -0.3px; }
        .title-group span { font-size: 12px; color: #777; }
        .user-actions { display: flex; align-items: center; gap: 8px; }
        .user-tag {
            display: inline-flex; align-items: center; gap: 6px;
            font-size: 12px; font-weight: 600; color: #444;
            padding: 6px 10px; border-radius: 50px; background: #f4f5f7;
        }
        .logout-btn {
            padding: 6px 14px; border-radius: 50px; background: #111; color: #fff;
            font-size: 12px; font-weight: 600; text-decoration: none;
            transition: background 0.15s;
        }
        .logout-btn:hover { background: #333; }
        .section-label {
            display: block; font-size: 12px; font-weight: 600; color: #666;
            text-transform: uppercase; letter-spacing: 0.4px; margin-bottom: 8px;
        }
        .pills { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 18px; }
        .pills input[type="radio"] { display: none; }
        .pills label {
            padding: 7px 16px; border-radius: 50px; background: #f0f1f3; color: #333;
            font-size: 13px; font-weight: 500; cursor: pointer;
            transition: background 0.15s, color 0.15s;
        }
        .pills label:hover { background: #e4e6ea; }
        .pills input[type="radio"]:checked + label {
            background: #111; color: #fff; font-weight: 600;
        }
        textarea {
            width: 100%; min-height: 120px; padding: 14px; margin-bottom: 16px;
            border: 1px solid #dcdfe4; border-radius: 14px; font-size: 15px;
            resize: vertical; line-height: 1.5;
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        textarea:focus {
            outline: none; border-color: #111;
            box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.08);
        }
        .submit-btn {
            width: 100%; padding: 13px; border: none; border-radius: 50px;
            background: #111; color: #fff; font-size: 15px; font-weight: 600;
            cursor: pointer; transition: background 0.15s;
        }
        .submit-btn:hover { background: #2c2c2c; }
        .error {
            margin-top: 18px; padding: 12px 14px; border-radius: 12px;
            background: #fdecea; border: 1px solid #f5c6cb; color: #b71c1c; font-size: 13px;
        }
        .result-card {
            margin-top: 18px; padding: 16px 18px; border-radius: 14px;
            background: #eff8f1; border: 1px solid #d4ebd8;
        }
        .result-header {
            display: flex; justify-content: space-between; align-items: center;
            margin-bottom: 10px;
        }
        .result-header span {
            font-size: 11px; font-weight: 700; text-transform: uppercase;
            letter-spacing: 0.5px; color: #2e7d32;
        }
        .copy-btn {
            padding: 5px 12px; border: none; border-radius: 50px;
            background: #d6ecd9; color: #1b5e20; font-size: 12px; font-weight: 600;
            cursor: pointer;
        }
        .copy-btn:hover { background: #c5e5ca; }
        .result-text {
            font-size: 22px; line-height: 1.6; color: #111;
            direction: rtl; text-align: right;
        }
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <div class="title-group">
                <h1>Darija Translator</h1>
                <span>PHP Web Client</span>
            </div>
            <div class="user-actions">
                <span class="user-tag">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10"/>
                        <circle cx="12" cy="10" r="4"/>
                        <path d="M18 20a6 6 0 0 0-12 0"/>
                    </svg>
                    <?= htmlspecialchars($apiUser, ENT_QUOTES, 'UTF-8') ?>
                </span>
                <a href="?logout=1" class="logout-btn">Logout</a>
            </div>
        </div>

        <form method="POST">
            <span class="section-label">Source Language</span>
            <div class="pills">
                <?php foreach ($languages as $value => $label): ?>
                    <?php $id = 'lang_' . ($value === '' ? 'auto' : strtolower($value)); ?>
                    <input type="radio" id="<?= $id ?>" name="sourceLang"
                           value="<?= htmlspecialchars($value, ENT_QUOTES, 'UTF-8') ?>"
                           <?= $sourceLang === $value ? 'checked' : '' ?>>
                    <label for="<?= $id ?>"><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></label>
                <?php endforeach; ?>
            </div>

            <label class="section-label" for="text">Text</label>
            <textarea id="text" name="text" placeholder="Write something to translate..."><?= htmlspecialchars($text, ENT_QUOTES, 'UTF-8') ?></textarea>

            <button type="submit" class="submit-btn">Translate to Darija</button>
        </form>

        <?php if ($error): ?>
            <div class="error"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>

        <?php if ($result !== null): ?>
            <div class="result-card">
                <div class="result-header">
                    <span>Moroccan Darija</span>
                    <button type="button" class="copy-btn" id="copyBtn">Copy</button>
                </div>
                <div class="result-text" id="resultText"><?= htmlspecialchars($result, ENT_QUOTES, 'UTF-8') ?></div>
            </div>
        <?php endif; ?>
    </div>

    <script>
        // Copy translated Darija text to clipboard
        const copyBtn = document.getElementById('copyBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', async () => {
                const txt = document.getElementById('resultText').textContent;
                await navigator.clipboard.writeText(txt);
                copyBtn.textContent = 'Copied!';
                setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
            });
        }
    </script>
</body>
</html>