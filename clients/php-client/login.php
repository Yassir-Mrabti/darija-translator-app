<?php
session_start();

// Redirect to translator if already authenticated
if (!empty($_SESSION['auth_user']) && !empty($_SESSION['auth_pass'])) {
    header('Location: index.php');
    exit;
}

$healthUrl = 'http://localhost:8080/darija-translator/api/translator/health';
$error     = isset($_GET['expired']) ? 'Session expired or invalid credentials. Please sign in again.' : '';
$username  = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = $_POST['password'] ?? '';

    if ($username === '' || $password === '') {
        $error = 'Please enter both username and password.';
    } else {
        // Verify credentials against WildFly protected health endpoint
        $ch = curl_init($healthUrl);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_HTTPAUTH       => CURLAUTH_BASIC,
            CURLOPT_USERPWD        => "$username:$password",
            CURLOPT_TIMEOUT        => 10,
        ]);

        curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr  = curl_error($ch);

        if ($curlErr) {
            $error = 'Could not connect to WildFly server.';
        } elseif ($httpCode === 200) {
            // Prevent session fixation and store credentials for API calls
            session_regenerate_id(true);
            $_SESSION['auth_user'] = $username;
            $_SESSION['auth_pass'] = $password;
            header('Location: index.php');
            exit;
        } elseif ($httpCode === 401) {
            $error = 'Invalid username or password.';
        } else {
            $error = "Authentication failed (HTTP $httpCode).";
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Sign In — Darija Translator</title>
    <style>
        * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
        body {
            margin: 0; min-height: 100vh; display: grid; place-items: center;
            padding: 20px; background: #f4f5f7; color: #111;
        }
        .card {
            width: 100%; max-width: 390px; background: #fff; padding: 32px;
            border-radius: 18px; border: 1px solid #eaecef;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.05);
        }
        .badge {
            display: inline-block; padding: 4px 10px; border-radius: 50px;
            background: #f0f1f3; color: #555; font-size: 11px; font-weight: 600;
            letter-spacing: 0.4px; text-transform: uppercase; margin-bottom: 10px;
        }
        h1 { font-size: 22px; margin: 0 0 6px; letter-spacing: -0.3px; }
        .subtitle { font-size: 14px; color: #666; margin: 0 0 24px; }
        label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #333; }
        input {
            width: 100%; padding: 11px 14px; margin-bottom: 16px;
            border: 1px solid #dcdfe4; border-radius: 12px; font-size: 14px;
            transition: border-color 0.15s, box-shadow 0.15s;
        }
        input:focus {
            outline: none; border-color: #111;
            box-shadow: 0 0 0 3px rgba(17, 17, 17, 0.08);
        }
        button {
            width: 100%; padding: 12px; margin-top: 4px; border: none; border-radius: 50px;
            background: #111; color: #fff; font-size: 15px; font-weight: 600;
            cursor: pointer; transition: background 0.15s;
        }
        button:hover { background: #2c2c2c; }
        .error {
            margin-bottom: 18px; padding: 11px 14px; border-radius: 12px;
            background: #fdecea; border: 1px solid #f5c6cb; color: #b71c1c; font-size: 13px;
        }
    </style>
</head>
<body>
    <div class="card">
        <span class="badge">PHP Client</span>
        <h1>Darija Translator</h1>
        <p class="subtitle">Sign in with your WildFly credentials to continue.</p>

        <?php if ($error): ?>
            <div class="error"><?= htmlspecialchars($error, ENT_QUOTES, 'UTF-8') ?></div>
        <?php endif; ?>

        <form method="POST">
            <label for="username">Username</label>
            <input id="username" name="username" type="text" placeholder="Enter username"
                   value="<?= htmlspecialchars($username, ENT_QUOTES, 'UTF-8') ?>" required autofocus>

            <label for="password">Password</label>
            <input id="password" name="password" type="password" placeholder="Enter password" required>

            <button type="submit">Sign In</button>
        </form>
    </div>
</body>
</html>