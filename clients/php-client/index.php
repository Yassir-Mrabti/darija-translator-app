<?php
$apiUrl  = 'http://localhost:8080/darija-translator/api/translator/translate';
$apiUser = 'wisd';
$apiPass = 'wisd2026';

$text       = '';
$sourceLang = '';
$result     = null;
$error      = null;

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
            $error = '401 Unauthorized: Please check your username and password.';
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
    <title>Darija Translator (PHP)</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 550px; margin: 40px auto; padding: 0 15px; background: #f5f5f5; }
        .card { background: #fff; padding: 20px; border-radius: 8px; border: 1px solid #ddd; }
        textarea, select, button { width: 100%; padding: 10px; margin: 8px 0 14px; box-sizing: border-box; font-size: 15px; }
        button { background: #222; color: #fff; border: none; border-radius: 4px; cursor: pointer; }
        .result { background: #eef7ee; padding: 15px; border-radius: 6px; font-size: 20px; direction: rtl; text-align: right; }
        .error { background: #fdecea; color: #b71c1c; padding: 12px; border-radius: 6px; }
    </style>
</head>
<body>  
    <div class="card">
        <h2>Darija Translator (Php Client)</h2>

        <form method="POST">
            <label for="sourceLang">Source Language</label>
            <select id="sourceLang" name="sourceLang">
                <option value="" <?= $sourceLang === '' ? 'selected' : '' ?>>Auto-detect</option>
                <option value="English" <?= $sourceLang === 'English' ? 'selected' : '' ?>>English</option>
                <option value="French" <?= $sourceLang === 'French' ? 'selected' : '' ?>>French</option>
                <option value="Spanish" <?= $sourceLang === 'Spanish' ? 'selected' : '' ?>>Spanish</option>
            </select>

            <label for="text">Text</label>
            <textarea id="text" name="text" rows="4" placeholder="Write something..."><?= htmlspecialchars($text, ENT_QUOTES, 'UTF-8') ?></textarea>

            <button type="submit">Translate to Darija</button>
        </form>

        <?php if ($error): ?>
            <div class="error"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>

        <?php if ($result !== null): ?>
            <div class="result"><?= htmlspecialchars($result, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>
    </div>
</body>
</html>