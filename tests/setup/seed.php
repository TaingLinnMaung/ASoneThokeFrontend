<?php

use App\Models\Product;
use App\Models\SellerProfile;
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Laravel\Passport\ClientRepository;

require 'vendor/autoload.php';
$app = require 'bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

if (storage_path() !== getenv('LARAVEL_STORAGE_PATH') || config('assets.disk') !== 'local') {
    throw new RuntimeException('Browser uploads require isolated local storage.');
}

if (! $app->environment('testing') || config('database.default') !== 'sqlite'
    || config('database.connections.sqlite.database') !== getenv('DB_DATABASE')
    || config('database.connections.sqlite.url') || filesize(getenv('DB_DATABASE')) !== 0) {
    throw new RuntimeException('Browser tests require a new, empty SQLite database.');
}

if ($kernel->call('migrate', ['--no-interaction' => true]) !== 0) {
    throw new RuntimeException($kernel->output());
}

app(ClientRepository::class)->createPersonalAccessGrantClient('Browser tests', 'users');
foreach (['buyer', 'admin', 'pending', 'active'] as $name) {
    $user = User::factory()->create([
        'name' => ucfirst($name).' Tester',
        'email' => $name.'@example.test',
        'role' => $name === 'admin' ? 'admin' : 'user',
    ]);
    if (in_array($name, ['pending', 'active'], true)) {
        $profile = SellerProfile::factory()->for($user)->create(['status' => $name]);
        if ($name === 'active') {
            Product::factory()->for($profile)->create();
        }
    }
}
