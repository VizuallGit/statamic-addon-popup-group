<?php

namespace Vizuall\PopupGroup\Fieldtypes;

use Statamic\Fieldtypes\Group;

class PopupGroupFieldtype extends Group
{
    protected static $handle = 'popup_group';

    protected function configFieldItems(): array
    {
        $items = parent::configFieldItems();

        array_unshift($items, [
            'display' => 'Button',
            'fields' => [
                'button_label' => [
                    'display' => 'Button Label',
                    'instructions' => 'Text shown on the button that opens the popup. Leave empty to use "Show options".',
                    'type' => 'text',
                    'width' => 50,
                ],
                'color_from_field' => [
                    'display' => 'Color from first field',
                    'instructions' => 'Use the first field\'s value as the button background color.',
                    'type' => 'toggle',
                    'default' => false,
                    'width' => 50,
                ],
            ],
        ]);

        return $items;
    }
}
