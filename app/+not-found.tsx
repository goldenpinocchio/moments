import { Link, Stack } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function NotFound() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This Moment is missing.</Text>
        <Text style={styles.body}>The page you requested does not exist yet.</Text>
        <Link href="/" asChild>
          <Pressable style={styles.button}>
            <Text style={styles.buttonText}>Go home</Text>
          </Pressable>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#091018',
    gap: 12,
  },
  title: {
    color: '#f4fbf6',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
  },
  body: {
    color: '#b7c6c0',
    textAlign: 'center',
    fontSize: 15,
    lineHeight: 22,
  },
  button: {
    marginTop: 8,
    backgroundColor: '#8fe3a5',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 16,
  },
  buttonText: {
    color: '#07100c',
    fontWeight: '800',
  },
});
