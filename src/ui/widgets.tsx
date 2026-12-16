import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { HOT_BONUS, HOT_THRESHOLD, MAX_HEAT } from '../game/cards';
import type { CardInstance, Statuses } from '../game/types';
import { CardView } from './CardView';
import { colors, serif } from './theme';

export function Bar({ value, max, color, label }: { value: number; max: number; color: string; label: string }) {
  return (
    <View style={styles.bar}>
      <View style={[styles.barFill, { width: `${(100 * Math.max(0, value)) / max}%`, backgroundColor: color }]} />
      <Text style={styles.barText}>{label}</Text>
    </View>
  );
}

export function StatusChips({ statuses, block }: { statuses: Statuses; block: number }) {
  const chips: { text: string; color: string }[] = [];
  if (block > 0) chips.push({ text: `Block ${block}`, color: colors.block });
  if (statuses.strength > 0) chips.push({ text: `Strength ${statuses.strength}`, color: colors.rust });
  if (statuses.exposed > 0) chips.push({ text: `Exposed ${statuses.exposed}`, color: '#d98a3b' });
  if (statuses.rattled > 0) chips.push({ text: `Rattled ${statuses.rattled}`, color: '#8a6bd1' });
  return (
    <View style={styles.chips}>
      {chips.map((c) => (
        <View key={c.text} style={[styles.chip, { borderColor: c.color }]}>
          <Text style={styles.chipText}>{c.text}</Text>
        </View>
      ))}
    </View>
  );
}

/** The Heat dial: cold, then the Hot band (+damage), then the redline. */
export function HeatGauge({
  heat,
  redline,
  hotAt = HOT_THRESHOLD,
  burn = heat,
}: {
  heat: number;
  redline: number;
  hotAt?: number;
  /** Damage an Overheat would deal right now. */
  burn?: number;
}) {
  const hot = heat >= hotAt;
  const over = heat >= redline;
  return (
    <View>
      <View style={styles.heatHeader}>
        <Text style={styles.heatLabel}>HEAT {heat}</Text>
        <Text style={[styles.heatState, { color: over ? colors.heatRed : hot ? colors.heatHot : colors.textDim }]}>
          {over ? `REDLINE! End turn = take ${burn}` : hot ? `HOT: attacks +${HOT_BONUS}` : `Hot at ${hotAt}`}
        </Text>
      </View>
      <View style={styles.heatRow}>
        {Array.from({ length: MAX_HEAT }, (_, i) => {
          const n = i + 1;
          const zone = n >= redline ? colors.heatRed : n >= hotAt ? colors.heatHot : colors.heatCold;
          return (
            <View
              key={i}
              style={[
                styles.heatCell,
                { borderColor: zone, backgroundColor: n <= heat ? zone : 'transparent' },
                n === redline && styles.redlineMark,
              ]}
            />
          );
        })}
      </View>
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary';
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        kind === 'secondary' && styles.buttonSecondary,
        { opacity: disabled ? 0.4 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, kind === 'secondary' && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
}

/** A sheet listing cards; with onPick it becomes a chooser. */
export function CardListModal({
  title,
  cards,
  onClose,
  onPick,
}: {
  title: string;
  cards: CardInstance[] | null;
  onClose: () => void;
  onPick?: (uid: string) => void;
}) {
  const { width } = useWindowDimensions();
  const cols = width > 600 ? 5 : 3;
  const cardW = Math.min(150, (Math.min(width, 900) - 24 - (cols - 1) * 10) / cols);
  return (
    <Modal visible={!!cards} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBg}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Button label="Close" kind="secondary" onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={styles.modalGrid}>
            {cards?.length === 0 ? <Text style={styles.empty}>Nothing here.</Text> : null}
            {cards?.map((c) => (
              <CardView key={c.uid} uid={c.uid} defId={c.defId} width={cardW} onPress={onPick ? () => onPick(c.uid) : undefined} />
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 18,
    backgroundColor: '#00000088',
    borderRadius: 9,
    overflow: 'hidden',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffffff22',
  },
  barFill: { position: 'absolute', left: 0, top: 0, bottom: 0 },
  barText: { color: '#fff', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 4, minHeight: 20 },
  chip: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: '#00000066' },
  chipText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  heatHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  heatLabel: { color: colors.text, fontWeight: '800', fontSize: 12 },
  heatState: { fontWeight: '800', fontSize: 12 },
  heatRow: { flexDirection: 'row', gap: 3 },
  heatCell: { flex: 1, height: 12, borderRadius: 3, borderWidth: 1.5 },
  redlineMark: { borderWidth: 2.5 },
  button: {
    backgroundColor: colors.brass,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#00000055',
  },
  buttonSecondary: { backgroundColor: 'transparent', borderColor: colors.panelEdge },
  buttonText: { color: colors.ink, fontWeight: '900', fontSize: 15, fontFamily: serif },
  modalBg: { flex: 1, backgroundColor: '#000000aa', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: colors.bg,
    maxHeight: '85%',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: 1,
    borderColor: colors.panelEdge,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12 },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '800', fontFamily: serif },
  modalGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12, justifyContent: 'center', paddingBottom: 40 },
  empty: { color: colors.textDim, padding: 20 },
});
