import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type Palette = (typeof Colors)['light'];

export function useTheme(): Palette {
  const scheme = useColorScheme() ?? 'light';
  return Colors[scheme];
}
