import { AddFilled, DownFilled, UpFilled } from '@mingcute/react-native/core-filled';
import { ITEM_SUB_CATEGORIES, type ReceiptItemInput } from '@walletwiz/validators';
import { randomUUID } from 'expo-crypto';
import { Fragment, type ReactNode, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip, ChipRow } from '@/components/chip';
import { MoneyInput } from '@/components/money-input';
import { SectionTitle } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { formatMoney } from '@/lib/format';
import { useCurrency } from '@/lib/use-currency';

/** An item on the review form. Items have no id until they're saved. */
export interface ItemDraft extends ReceiptItemInput {
  key: string;
}

/** The receipt's items. Tapping one opens its fields in place. */
export function ReceiptItems({
  items,
  onChange,
}: {
  items: ItemDraft[];
  onChange: (items: ItemDraft[]) => void;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);

  function addItem() {
    const key = randomUUID();
    onChange([
      ...items,
      {
        key,
        rawName: null,
        name: '',
        subCategory: 'Other',
        quantity: 1,
        totalCents: 0,
        discountCents: 0,
      },
    ]);
    setOpenKey(key);
  }

  return (
    <View className="gap-3">
      <SectionTitle>{items.length > 0 ? `Items (${items.length})` : 'Items'}</SectionTitle>
      <View className="overflow-hidden rounded-2xl bg-card">
        {items.map((item) => {
          const isOpen = item.key === openKey;
          return (
            <Fragment key={item.key}>
              <ItemRow
                item={item}
                isOpen={isOpen}
                onPress={() => setOpenKey(isOpen ? null : item.key)}
              />
              {isOpen ? (
                <ItemEditor
                  item={item}
                  onChange={(changes) =>
                    onChange(
                      items.map((other) => (other === item ? { ...item, ...changes } : other)),
                    )
                  }
                  onRemove={() => onChange(items.filter((other) => other !== item))}
                />
              ) : null}
              <View className="ml-5 h-px bg-border" />
            </Fragment>
          );
        })}
        <Pressable
          role="button"
          className="h-12 flex-row items-center gap-2 px-5 active:opacity-60"
          onPress={addItem}
        >
          <Icon as={AddFilled} size={18} className="text-primary" />
          <Text className="font-semibold text-primary">Add item</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ItemRow({
  item,
  isOpen,
  onPress,
}: {
  item: ItemDraft;
  isOpen: boolean;
  onPress: () => void;
}) {
  const currency = useCurrency();
  const details = [
    item.subCategory,
    // Weights are left out: receipts rarely say clearly which unit they're in.
    Number.isInteger(item.quantity) && item.quantity > 1 ? `Qty ${item.quantity}` : null,
    item.discountCents > 0 ? `${formatMoney(item.discountCents, currency)} off` : null,
  ];
  return (
    <Pressable
      role="button"
      accessibilityState={{ expanded: isOpen }}
      className="min-h-[56px] flex-row items-center gap-3 px-5 py-2.5 active:opacity-60"
      onPress={onPress}
    >
      <View className="flex-1">
        <Text numberOfLines={1} className="font-medium">
          {item.name || 'New item'}
        </Text>
        <Text numberOfLines={1} className="text-sm text-muted-foreground">
          {details.filter(Boolean).join(' · ')}
        </Text>
      </View>
      <Text className="font-medium" style={{ fontVariant: ['tabular-nums'] }}>
        {formatMoney(item.totalCents - item.discountCents, currency)}
      </Text>
      <Icon as={isOpen ? UpFilled : DownFilled} size={16} className="text-muted-foreground" />
    </Pressable>
  );
}

function ItemEditor({
  item,
  onChange,
  onRemove,
}: {
  item: ItemDraft;
  onChange: (changes: Partial<ReceiptItemInput>) => void;
  onRemove: () => void;
}) {
  // The current one first, so it's in view. Fixed while open, so chips don't jump.
  const [subCategories] = useState(() => [
    item.subCategory,
    ...ITEM_SUB_CATEGORIES.filter((subCategory) => subCategory !== item.subCategory),
  ]);

  return (
    <View className="gap-4 px-5 pb-3 pt-1">
      <LabeledField label={item.rawName ? `Name · printed as “${item.rawName}”` : 'Name'}>
        <Input
          value={item.name}
          onChangeText={(name) => onChange({ name })}
          accessibilityLabel="Item name"
          placeholder="What is it?"
          autoCapitalize="words"
          autoFocus={!item.name}
          returnKeyType="done"
          maxLength={100}
          className="h-11 rounded-xl bg-background"
        />
      </LabeledField>
      <View className="flex-row gap-3">
        <LabeledField label="Price">
          <MoneyInput
            cents={item.totalCents}
            label="Price"
            className={AMOUNT_FIELD}
            onChange={(totalCents) => onChange({ totalCents })}
          />
        </LabeledField>
        <LabeledField label="Discount">
          <MoneyInput
            cents={item.discountCents}
            label="Discount"
            className={AMOUNT_FIELD}
            onChange={(discountCents) => onChange({ discountCents })}
          />
        </LabeledField>
      </View>
      <ChipRow>
        {subCategories.map((subCategory) => (
          <Chip
            key={subCategory}
            label={subCategory}
            selected={subCategory === item.subCategory}
            onPress={() => onChange({ subCategory })}
          />
        ))}
      </ChipRow>
      <Button variant="ghost" onPress={onRemove}>
        <Text className="font-semibold text-destructive">Remove item</Text>
      </Button>
    </View>
  );
}

const AMOUNT_FIELD =
  'h-11 rounded-xl border border-input bg-background px-3 text-base leading-5 text-foreground placeholder:text-muted-foreground';

function LabeledField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="flex-1 gap-1.5">
      <Text numberOfLines={1} className="text-sm text-muted-foreground">
        {label}
      </Text>
      {children}
    </View>
  );
}
