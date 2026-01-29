import { useState } from 'react';
import { styled, Input as TamaguiInput, GetProps, XStack, YStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

// Professional styled Input with elegant focus states
const StyledInput = styled(TamaguiInput, {
  name: 'Input',
  backgroundColor: '#FFFFFF',
  borderWidth: 1,
  borderColor: '#E5E7EB',
  borderRadius: 12,
  paddingHorizontal: '$4',
  paddingVertical: '$3',
  fontSize: 15,
  color: '#1F2937',
  placeholderTextColor: '#9CA3AF',
  minHeight: 52,
  
  // Smooth transition for focus
  animation: 'fast',

  focusStyle: {
    borderColor: '#2B8B7B',
    borderWidth: 2,
    // Focus ring glow effect
    shadowColor: '#2B8B7B',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    outlineWidth: 0,
  },

  hoverStyle: {
    borderColor: '#B8E0D4',
    backgroundColor: '#FAFBFC',
  },

  disabledStyle: {
    opacity: 0.5,
    backgroundColor: '#F3F4F6',
    cursor: 'not-allowed',
  },

  variants: {
    size: {
      sm: {
        paddingHorizontal: '$3',
        paddingVertical: '$2',
        fontSize: 13,
        minHeight: 40,
        borderRadius: 10,
      },
      md: {
        paddingHorizontal: '$4',
        paddingVertical: '$3',
        fontSize: 15,
        minHeight: 48,
        borderRadius: 12,
      },
      lg: {
        paddingHorizontal: '$5',
        paddingVertical: '$3.5',
        fontSize: 16,
        minHeight: 56,
        borderRadius: 14,
      },
      // Legacy sizes
      small: {
        paddingHorizontal: '$3',
        paddingVertical: '$2',
        fontSize: 13,
        minHeight: 40,
      },
      medium: {
        paddingHorizontal: '$4',
        paddingVertical: '$3',
        fontSize: 15,
        minHeight: 48,
      },
      large: {
        paddingHorizontal: '$5',
        paddingVertical: '$3.5',
        fontSize: 16,
        minHeight: 56,
      },
    },
    variant: {
      default: {
        backgroundColor: '#FFFFFF',
        borderColor: '#E5E7EB',
      },
      filled: {
        backgroundColor: '#F3F4F6',
        borderColor: 'transparent',
        focusStyle: {
          backgroundColor: '#FFFFFF',
          borderColor: '#2B8B7B',
          borderWidth: 2,
        },
      },
      outlined: {
        backgroundColor: 'transparent',
        borderColor: '#D1D5DB',
        borderWidth: 1,
      },
    },
    error: {
      true: {
        borderColor: '#EF4444',
        borderWidth: 1,
        focusStyle: {
          borderColor: '#EF4444',
          borderWidth: 2,
          shadowColor: '#EF4444',
          shadowOpacity: 0.15,
        },
      },
    },
    success: {
      true: {
        borderColor: '#10B981',
        focusStyle: {
          borderColor: '#10B981',
          shadowColor: '#10B981',
        },
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
    },
  } as const,

  defaultVariants: {
    size: 'md',
    variant: 'default',
  },
});

// Icon button for password toggle with hover effect
const IconButton = styled(XStack, {
  name: 'IconButton',
  position: 'absolute',
  right: 12,
  top: 0,
  bottom: 0,
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  padding: '$1',
  borderRadius: 8,
  
  hoverStyle: {
    backgroundColor: 'rgba(43, 139, 123, 0.08)',
  },
  pressStyle: {
    opacity: 0.7,
    backgroundColor: 'rgba(43, 139, 123, 0.12)',
  },
});

export type InputType = 'text' | 'email' | 'password';

export interface InputProps extends Omit<GetProps<typeof StyledInput>, 'secureTextEntry'> {
  type?: InputType;
  label?: string;
  errorMessage?: string;
  leftIcon?: FeatherIconName;
}

export function Input({
  type = 'text',
  label,
  errorMessage,
  error,
  leftIcon,
  ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);

  const isPassword = type === 'password';
  const hasError = error || !!errorMessage;

  const getKeyboardType = () => {
    switch (type) {
      case 'email':
        return 'email-address';
      default:
        return 'default';
    }
  };

  const getAutoCapitalize = () => {
    switch (type) {
      case 'email':
        return 'none';
      case 'password':
        return 'none';
      default:
        return 'sentences';
    }
  };

  return (
    <YStack gap="$1" width={props.fullWidth ? '100%' : undefined}>
      {label && (
        <Text fontSize="$2" fontWeight="500" color="$textSecondary">
          {label}
        </Text>
      )}
      <XStack position="relative" width="100%" alignItems="center">
        {leftIcon && (
          <XStack
            position="absolute"
            left={12}
            top={0}
            bottom={0}
            alignItems="center"
            justifyContent="center"
            zIndex={1}
          >
            <Feather name={leftIcon} size={20} color="#9CA3AF" />
          </XStack>
        )}
        <StyledInput
          {...props}
          error={hasError}
          keyboardType={getKeyboardType()}
          autoCapitalize={getAutoCapitalize()}
          secureTextEntry={isPassword && !showPassword}
          paddingLeft={leftIcon ? '$8' : '$3'}
          paddingRight={isPassword ? '$8' : undefined}
          width="100%"
        />
        {isPassword && (
          <IconButton onPress={() => setShowPassword(!showPassword)}>
            <Feather
              name={showPassword ? 'eye-off' : 'eye'}
              size={20}
              color="#9CA3AF"
            />
          </IconButton>
        )}
      </XStack>
      {errorMessage && (
        <Text fontSize="$1" color="$danger">
          {errorMessage}
        </Text>
      )}
    </YStack>
  );
}
