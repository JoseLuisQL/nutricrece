import { useState, useCallback, memo, forwardRef } from 'react';
import { 
  TextInput as RNTextInput, 
  StyleSheet, 
  View, 
  Pressable,
  Platform,
  ViewStyle,
} from 'react-native';
import { Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

interface AuthInputProps {
  placeholder: string;
  icon?: FeatherIconName;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'number-pad' | 'numeric';
  autoCapitalize?: 'none' | 'words' | 'sentences';
  autoComplete?: 'email' | 'password' | 'new-password' | 'name';
  error?: string;
  onChangeText: (text: string) => void;
  defaultValue?: string;
  editable?: boolean;
  onSubmitEditing?: () => void;
  returnKeyType?: 'next' | 'done' | 'go';
  maxLength?: number;
  style?: ViewStyle;
}

const webStyles = {
  container: {
    boxShadow: 'inset 4px 4px 8px rgba(43, 139, 123, 0.08), inset -4px -4px 8px rgba(255, 255, 255, 0.95)',
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  containerFocused: {
    boxShadow: 'inset 5px 5px 10px rgba(43, 139, 123, 0.12), inset -5px -5px 10px rgba(255, 255, 255, 0.98)',
    transform: [{ scale: 1.01 }],
  },
  containerError: {
    boxShadow: 'inset 4px 4px 8px rgba(239, 68, 68, 0.12), inset -4px -4px 8px rgba(255, 255, 255, 0.9)',
  },
  iconContainer: {
    boxShadow: '2px 2px 4px rgba(43, 139, 123, 0.1), -2px -2px 4px rgba(255, 255, 255, 0.9)',
    transition: 'all 0.25s ease',
  },
  iconContainerFocused: {
    boxShadow: '3px 3px 6px rgba(43, 139, 123, 0.15), -3px -3px 6px rgba(255, 255, 255, 0.95)',
    background: 'linear-gradient(145deg, #e8f5f0, #d4ede5)',
  },
};

export const AuthInput = memo(forwardRef<RNTextInput, AuthInputProps>(function AuthInput(
  {
    placeholder,
    icon,
    secureTextEntry: initialSecure = false,
    keyboardType = 'default',
    autoCapitalize = 'none',
    autoComplete,
    error,
    onChangeText,
    defaultValue = '',
    editable = true,
    onSubmitEditing,
    returnKeyType,
    maxLength,
    style,
  },
  ref
) {
  const [isSecure, setIsSecure] = useState(initialSecure);
  const [isFocused, setIsFocused] = useState(false);
  const isWeb = Platform.OS === 'web';

  const toggleSecure = useCallback(() => {
    setIsSecure(prev => !prev);
  }, []);

  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);

  return (
    <View style={[styles.wrapper, style]}>
      <View 
        style={[
          styles.container,
          isWeb && webStyles.container as object,
          isFocused && styles.containerFocused,
          isFocused && isWeb && webStyles.containerFocused as object,
          error && styles.containerError,
          error && isWeb && webStyles.containerError as object,
        ]}
      >
        {icon && (
          <View 
            style={[
              styles.iconContainer,
              isWeb && webStyles.iconContainer as object,
              isFocused && styles.iconContainerFocused,
              isFocused && isWeb && webStyles.iconContainerFocused as object,
            ]}
          >
            <Feather 
              name={icon} 
              size={20} 
              color={isFocused ? '#2B8B7B' : error ? '#EF4444' : '#9CA3AF'} 
            />
          </View>
        )}
        <RNTextInput
          ref={ref}
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={isWeb ? '#9CA3AF' : '#7B8794'}
          defaultValue={defaultValue}
          onChangeText={onChangeText}
          secureTextEntry={isSecure}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          editable={editable}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          maxLength={maxLength}
          blurOnSubmit={returnKeyType === 'done' || returnKeyType === 'go'}
        />
        {initialSecure && (
          <Pressable 
            onPress={toggleSecure} 
            style={styles.eyeButton}
            hitSlop={8}
          >
            <View style={[styles.eyeIconContainer, isWeb && webStyles.iconContainer as object]}>
              <Feather 
                name={isSecure ? 'eye' : 'eye-off'} 
                size={18} 
                color="#6B7280" 
              />
            </View>
          </Pressable>
        )}
      </View>
      {error && (
        <View style={styles.errorContainer}>
          <Feather name="alert-circle" size={12} color="#EF4444" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
    </View>
  );
}));

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f5f3',
    borderRadius: 16,
    height: 58,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    ...Platform.select({
      ios: {
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 3, height: 3 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  containerFocused: {
    backgroundColor: '#e8f0ed',
    borderColor: 'rgba(43, 139, 123, 0.2)',
    ...Platform.select({
      ios: {
        shadowOpacity: 0.12,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  containerError: {
    backgroundColor: '#fef8f8',
    borderColor: 'rgba(239, 68, 68, 0.3)',
    ...Platform.select({
      ios: {
        shadowColor: '#EF4444',
      },
      default: {},
    }),
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e8f5f0',
    marginRight: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 2, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  iconContainerFocused: {
    backgroundColor: '#d4ede5',
    ...Platform.select({
      ios: {
        shadowOpacity: 0.15,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    paddingVertical: 16,
    fontWeight: '500',
  },
  eyeButton: {
    padding: 4,
    marginLeft: 8,
  },
  eyeIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f0f5f3',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginLeft: 4,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 13,
    fontWeight: '500',
  },
});
