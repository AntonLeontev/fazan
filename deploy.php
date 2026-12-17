<?php

namespace Deployer;

require 'recipe/laravel.php';
require 'contrib/npm.php';

// Config

set('repository', 'https://github.com/AntonLeontev/fazan.git');
set('keep_releases', 1);

add('shared_files', []);
add('shared_dirs', []);
add('writable_dirs', []);

// Hosts

host('176.109.110.219')
    ->set('remote_user', 'deployer')
    ->set('deploy_path', '~/fazan');

// Hooks

after('deploy:vendors', 'npm:install');
after('npm:install', 'npm:build');
after('deploy:failed', 'deploy:unlock');
