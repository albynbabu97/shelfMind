import { ReactNode } from 'react';
import { StyleSheet, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../constants/Colors';

type ScreenProps = {
  children: ReactNode;
  style?: ViewStyle;
  edges?: Edge[];
};

// Shared screen wrapper — keeps content below the status bar
export default function Screen({
  children,
  style,
  edges = ['top'],
}: ScreenProps) {
  return (
    <SafeAreaView style={[styles.screen, style]} edges={edges}>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
