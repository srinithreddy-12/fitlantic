import { StyleSheet, Text, View } from 'react-native';

import { Fonts, Palette } from '@/constants/theme';

export default function ComingSoon({ title }: { title: string }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>Coming soon</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 28,
    color: Palette.text,
  },
  subtitle: {
    fontFamily: Fonts.body,
    fontSize: 16,
    color: Palette.textMuted,
  },
});
