import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from 'react-native';

import { CelebrationEvent, subscribeCelebration } from '@/lib/celebration';

type Particle = {
  id: number;
  emoji: string;
  angle: number;
  distance: number;
  rotation: number;
  scale: number;
};

type Burst = {
  id: number;
  kind: CelebrationEvent['kind'];
  emoji: string;
  message?: string;
  particles: Particle[];
  anim: Animated.Value;
};

const TICK_EMOJIS = ['✨', '⭐', '💫', '🌟'];
const BIG_EMOJIS = ['🎉', '🎊', '🏆', '🌟', '✨', '💫', '⭐', '🎯'];

function makeBurst(event: CelebrationEvent): Burst {
  const big = event.kind === 'big';
  const count = big ? 14 : 8;
  const pool = big ? BIG_EMOJIS : TICK_EMOJIS;
  const baseEmoji = event.emoji || (big ? '🏆' : '✨');
  const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
    id: i,
    emoji: pool[Math.floor(Math.random() * pool.length)],
    angle: (Math.PI * 2 * i) / count + Math.random() * 0.4,
    distance: (big ? 180 : 110) + Math.random() * (big ? 80 : 40),
    rotation: (Math.random() - 0.5) * 720,
    scale: 0.8 + Math.random() * 0.7,
  }));
  return {
    id: Date.now() + Math.random(),
    kind: event.kind,
    emoji: baseEmoji,
    message: event.message,
    particles,
    anim: new Animated.Value(0),
  };
}

export function CelebrationHost() {
  const [bursts, setBursts] = useState<Burst[]>([]);
  const dims = useWindowDimensions();
  const cleanupTimers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const unsub = subscribeCelebration((event) => {
      const burst = makeBurst(event);
      setBursts((b) => [...b, burst]);
      const duration = event.kind === 'big' ? 1700 : 900;
      Animated.timing(burst.anim, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      const t = setTimeout(() => {
        setBursts((b) => b.filter((x) => x.id !== burst.id));
        cleanupTimers.current.delete(burst.id);
      }, duration + 50);
      cleanupTimers.current.set(burst.id, t);
    });
    return () => {
      unsub();
      cleanupTimers.current.forEach(clearTimeout);
      cleanupTimers.current.clear();
    };
  }, []);

  if (bursts.length === 0) return null;

  const cx = dims.width / 2;
  const cy = dims.height / 2;

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      {bursts.map((b) => {
        const big = b.kind === 'big';
        const centerScale = b.anim.interpolate({
          inputRange: [0, 0.3, 1],
          outputRange: [0.2, big ? 1.6 : 1.2, big ? 1.2 : 0.9],
        });
        const centerOpacity = b.anim.interpolate({
          inputRange: [0, 0.15, 0.85, 1],
          outputRange: [0, 1, 1, 0],
        });
        const messageOpacity = b.anim.interpolate({
          inputRange: [0, 0.2, 0.85, 1],
          outputRange: [0, 1, 1, 0],
        });
        return (
          <View key={b.id} style={[StyleSheet.absoluteFill, styles.center]}>
            {b.particles.map((p) => {
              const tx = b.anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, Math.cos(p.angle) * p.distance],
              });
              const ty = b.anim.interpolate({
                inputRange: [0, 1],
                outputRange: [0, Math.sin(p.angle) * p.distance],
              });
              const rot = b.anim.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${p.rotation}deg`],
              });
              const opacity = b.anim.interpolate({
                inputRange: [0, 0.2, 0.8, 1],
                outputRange: [0, 1, 1, 0],
              });
              return (
                <Animated.Text
                  key={p.id}
                  style={[
                    styles.particle,
                    {
                      fontSize: big ? 28 : 22,
                      opacity,
                      transform: [
                        { translateX: tx },
                        { translateY: ty },
                        { rotate: rot },
                        { scale: p.scale },
                      ],
                    },
                  ]}>
                  {p.emoji}
                </Animated.Text>
              );
            })}
            <Animated.Text
              style={[
                styles.centerEmoji,
                {
                  fontSize: big ? 96 : 64,
                  opacity: centerOpacity,
                  transform: [{ scale: centerScale }],
                },
              ]}>
              {b.emoji}
            </Animated.Text>
            {b.message ? (
              <Animated.Text
                style={[
                  styles.message,
                  { opacity: messageOpacity, top: cy + (big ? 70 : 50) },
                ]}>
                {b.message}
              </Animated.Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  particle: { position: 'absolute' },
  centerEmoji: { position: 'absolute' },
  message: {
    position: 'absolute',
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    textShadow: '0 0 6px rgba(0,0,0,0.4)',
  } as any,
});
