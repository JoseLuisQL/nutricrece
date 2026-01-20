import { View, Text, StyleSheet } from 'react-native';

export default function ChildrenScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Ninos</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333333',
  },
});
