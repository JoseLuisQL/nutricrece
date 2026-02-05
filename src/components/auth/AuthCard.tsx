import { memo, ReactNode } from 'react';
import { StyleSheet, View, Platform } from 'react-native';

interface AuthCardProps {
  children: ReactNode;
  style?: object;
}

const webStyles = {
  card: {
    background: 'linear-gradient(145deg, #f8fcfb, #e8f3ef)',
    boxShadow: `
      12px 12px 24px rgba(43, 139, 123, 0.15),
      -12px -12px 24px rgba(255, 255, 255, 0.95),
      inset 0 0 0 1px rgba(255, 255, 255, 0.6)
    `,
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  cardHover: {
    boxShadow: `
      16px 16px 32px rgba(43, 139, 123, 0.18),
      -16px -16px 32px rgba(255, 255, 255, 0.98),
      inset 0 0 0 1px rgba(255, 255, 255, 0.7)
    `,
  },
};

export const AuthCard = memo(function AuthCard({ children, style }: AuthCardProps) {
  const isWeb = Platform.OS === 'web';
  
  return (
    <View 
      style={[
        styles.card, 
        isWeb && webStyles.card as object,
        style
      ]}
    >
      {children}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#f5fbf9',
    borderRadius: 28,
    padding: 36,
    width: '100%',
    maxWidth: 440,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.6)',
    ...Platform.select({
      ios: {
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 10, height: 10 },
        shadowOpacity: 0.15,
        shadowRadius: 24,
      },
      android: {
        elevation: 12,
      },
      default: {},
    }),
  },
});
