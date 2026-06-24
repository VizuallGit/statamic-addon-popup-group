<?php

namespace Vizuall\PopupGroup;

use Statamic\Providers\AddonServiceProvider as BaseAddonServiceProvider;

class AddonServiceProvider extends BaseAddonServiceProvider
{
    protected $fieldtypes = [
        Fieldtypes\PopupGroupFieldtype::class,
    ];

    protected $scripts = [
        __DIR__.'/../resources/js/addon.js',
    ];
}
