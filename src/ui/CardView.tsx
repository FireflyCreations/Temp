import React, { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { CARDS } from '../game/cards';
import { cardArt } from './art';
import { colors, rarityColor, serif, typeColor } from './theme';

const KEYWORDS = /(Heat up \d+|Vent[a-z]*|Heat|Block|Exposed|Rattled|Strength|Scrip|Exhaust|Energy|Overheat[a-z]*|Hot|Unplayable)/g;

/** Rules text with keywords in bold, like a printed card. */
function RulesText({ text, size }: { text: string; size: number }) {
  const parts = text.split(KEYWORDS);
  return (
    <Text style={[styles.rules, { fontSize: size, lineHeight: size * 1.25 }]}>
      {parts.map((p, i) =>
        p.match(KEYWORDS) ? (
          <Text key={i} style={styles.keyword}>
            {p}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

interface Props {
  defId: string;
  /** The card instance, so duplicate copies can show different paintings. */
  uid?: string;
  width: number;
  disabled?: boolean;
  selected?: boolean;
  showQuote?: boolean;
  onPress?: () => void;
}

export const CardView = memo(function CardView({ defId, uid, width, disabled, selected, showQuote, onPress }: Props) {
  const def = CARDS[defId];
  const s = width / 130; // everything scales from a 130px-wide design
  const height = width * 1.4;
  const tint = typeColor[def.type];

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`${def.name}, ${def.unplayable ? 'unplayable' : `costs ${def.cost}`}. ${def.text}`}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          height,
          borderRadius: 10 * s,
          borderColor: selected ? colors.brass : tint,
          borderWidth: (selected ? 3 : 2) * s,
          opacity: disabled ? 0.5 : 1,
          transform: [{ translateY: pressed && !disabled ? -8 : 0 }, { scale: pressed && !disabled ? 1.03 : 1 }],
        },
      ]}
    >
      <View style={[styles.nameBar, { backgroundColor: tint, paddingLeft: 24 * s, height: 22 * s }]}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.name, { fontSize: 12 * s }]}>
          {def.name}
        </Text>
      </View>

      <View style={{ borderBottomWidth: 2 * s, borderColor: tint }}>
        <Image
          source={cardArt(def.id, uid)}
          style={{ width: width - 4 * s, height: ((width - 4 * s) * 5) / 7 }}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
      </View>

      <View style={[styles.typeRow, { height: 14 * s }]}>
        <Text style={[styles.type, { fontSize: 8 * s, color: tint }]}>{def.type.toUpperCase()}</Text>
        <View style={[styles.gem, { width: 7 * s, height: 7 * s, backgroundColor: rarityColor[def.rarity] }]} />
      </View>

      <View style={[styles.body, { paddingHorizontal: 6 * s }]}>
        <RulesText text={def.text} size={9.5 * s} />
        {showQuote ? (
          <Text style={[styles.quote, { fontSize: 7.5 * s }]} numberOfLines={3}>
            {def.quote}
          </Text>
        ) : null}
      </View>

      <View
        style={[
          styles.cost,
          { width: 26 * s, height: 26 * s, borderRadius: 13 * s, left: -4 * s, top: -4 * s, borderWidth: 2 * s },
        ]}
      >
        <Text style={[styles.costText, { fontSize: 14 * s }]}>{def.unplayable ? '–' : def.cost}</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.parchment,
    overflow: 'visible',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  nameBar: { justifyContent: 'center', paddingRight: 6, borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  name: { color: '#fff', fontFamily: serif, fontWeight: '700' },
  typeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 6 },
  type: { fontWeight: '800', letterSpacing: 1 },
  gem: { borderRadius: 2, transform: [{ rotate: '45deg' }] },
  body: { flex: 1, justifyContent: 'space-between', paddingBottom: 4 },
  rules: { color: colors.ink, fontFamily: serif, textAlign: 'center' },
  keyword: { fontWeight: '800' },
  quote: { color: colors.inkSoft, fontStyle: 'italic', textAlign: 'center', fontFamily: serif },
  cost: {
    position: 'absolute',
    backgroundColor: colors.energy,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  costText: { color: colors.ink, fontWeight: '900' },
});
