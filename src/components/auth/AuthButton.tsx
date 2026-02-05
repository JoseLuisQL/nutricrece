import { memo, ReactNode } from 'react';
import { 
  Pressable, 
  StyleSheet, 
  ViewStyle,
  View,
  Platform,
} from 'react-native';
import { Text, XStack, Spinner, isWeb } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

interface AuthButtonProps {
  children: ReactNode;
  onPress: () => void;
  variant?: 'primary' | 'outline';
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  icon?: FeatherIconName;
  style?: ViewStyle;
}

const webStyles = {
  button: {
    cursor: 'pointer',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  buttonPrimary: {
    background: 'linear-gradient(145deg, #32a08e, #258575)',
    boxShadow: `
      6px 6px 16px rgba(43, 139, 123, 0.4),
      -4px -4px 12px rgba(255, 255, 255, 0.15),
      inset 0 1px 0 rgba(255, 255, 255, 0.15)
    `,
  },
  buttonPrimaryHover: {
    transform: 'translateY(-2px)',
    boxShadow: `
      8px 8px 20px rgba(43, 139, 123, 0.5),
      -6px -6px 16px rgba(255, 255, 255, 0.2),
      inset 0 1px 0 rgba(255, 255, 255, 0.2)
    `,
  },
  buttonPrimaryPressed: {
    background: 'linear-gradient(145deg, #258575, #32a08e)',
    transform: 'translateY(1px)',
    boxShadow: `
      inset 4px 4px 8px rgba(0, 0, 0, 0.2),
      inset -2px -2px 6px rgba(255, 255, 255, 0.1)
    `,
  },
  buttonOutline: {
    boxShadow: `
      5px 5px 12px rgba(43, 139, 123, 0.12),
      -5px -5px 12px rgba(255, 255, 255, 0.9),
      inset 0 0 0 2px #2B8B7B
    `,
    background: 'linear-gradient(145deg, #f8fcfb, #e8f3ef)',
  },
  buttonOutlineHover: {
    transform: 'translateY(-2px)',
    boxShadow: `
      7px 7px 16px rgba(43, 139, 123, 0.15),
      -7px -7px 16px rgba(255, 255, 255, 0.95),
      inset 0 0 0 2px #2B8B7B
    `,
  },
  buttonOutlinePressed: {
    transform: 'translateY(1px)',
    boxShadow: `
      inset 3px 3px 6px rgba(43, 139, 123, 0.15),
      inset -3px -3px 6px rgba(255, 255, 255, 0.9),
      inset 0 0 0 2px #2B8B7B
    `,
  },
  buttonDisabled: {
    cursor: 'not-allowed',
    opacity: 0.6,
  },
};

export const AuthButton = memo(function AuthButton({
  children,
  onPress,
  variant = 'primary',
  loading = false,
  loadingText,
  disabled = false,
  icon,
  style,
}: AuthButtonProps) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.button,
            isWeb && webStyles.button as object,
            isPrimary ? styles.buttonPrimary : styles.buttonOutline,
            isWeb && (isPrimary ? webStyles.buttonPrimary : webStyles.buttonOutline) as object,
            pressed && (isPrimary ? styles.buttonPrimaryPressed : styles.buttonOutlinePressed),
            pressed && isWeb && (isPrimary ? webStyles.buttonPrimaryPressed : webStyles.buttonOutlinePressed) as object,
            isDisabled && styles.buttonDisabled,
            isDisabled && isWeb && webStyles.buttonDisabled as object,
            style,
          ]}
        >
          {loading ? (
            <XStack gap="$2" alignItems="center">
              <Spinner size="small" color={isPrimary ? 'white' : '#2B8B7B'} />
              <Text 
                color={isPrimary ? 'white' : '#2B8B7B'} 
                fontWeight="600" 
                fontSize={15}
              >
                {loadingText || 'Cargando...'}
              </Text>
            </XStack>
          ) : (
            <XStack gap="$2" alignItems="center">
              {icon && (
                <View style={[
                  styles.iconContainer,
                  !isPrimary && styles.iconContainerOutline,
                ]}>
                  <Feather 
                    name={icon} 
                    size={18} 
                    color={isPrimary ? 'white' : '#2B8B7B'} 
                  />
                </View>
              )}
              <Text
                color={isPrimary ? 'white' : '#2B8B7B'}
                fontWeight="700"
                fontSize={16}
                textTransform="uppercase"
                letterSpacing={0.8}
              >
                {children}
              </Text>
            </XStack>
          )}
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  button: {
    borderRadius: 16,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  buttonPrimary: {
    backgroundColor: '#2B8B7B',
    ...Platform.select({
      ios: {
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 6, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  buttonPrimaryPressed: {
    backgroundColor: '#247A6B',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.3,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  buttonOutline: {
    backgroundColor: '#f5fbf9',
    borderWidth: 2,
    borderColor: '#2B8B7B',
    ...Platform.select({
      ios: {
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 5, height: 5 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  buttonOutlinePressed: {
    backgroundColor: '#e8f0ed',
    ...Platform.select({
      ios: {
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.08,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  iconContainerOutline: {
    backgroundColor: 'rgba(43, 139, 123, 0.1)',
  },
});
