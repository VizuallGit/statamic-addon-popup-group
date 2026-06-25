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
                'button_style' => [
                    'display' => 'Button color',
                    'instructions' => 'Choose how the button background color is determined.',
                    'type' => 'select',
                    'options' => [
                        'highlight'   => 'Highlighted',
                        'default'     => 'Default',
                        'color_field' => 'From color field',
                    ],
                    'default' => 'highlight',
                    'width' => 50,
                ],
            ],
        ]);

        return $items;
    }
}
