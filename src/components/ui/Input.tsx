import { useState } from 'react';
import { styled, Input as TamaguiInput, GetProps, XStack, YStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

type FeatherIconName = ComponentProps<typeof Feather>['name'];

// Base styled Input
const StyledInput = styled(TamaguiInput, {
  name: 'Input',
  backgroundColor: '$background',
  borderWidth: 1,
  borderColor: '#E5E7EB',
  borderRadius: 12,
  paddingHorizontal: '$3',
  paddingVertical: '$2',
  fontSize: '$3',
  color: '$color',
  placeholderTextColor: '#9CA3AF',
  minHeight: 48,

  focusStyle: {
    borderColor: '#2B8B7B',
    outlineWidth: 0,
  },

  hoverStyle: {
    borderColor: '#D1D5DB',
  },

  disabledStyle: {
    opacity: 0.5,
    backgroundColor: '$backgroundStrong',
  },

  variants: {
    size: {
      small: {
        paddingHorizontal: '$2',
        paddingVertical: '$1',
        fontSize: '$2',
        minHeight: '$4',
      },
      medium: {
        paddingHorizontal: '$3',
        paddingVertical: '$2',
        fontSize: '$3',
        minHeight: '$5',
      },
      large: {
        paddingHorizontal: '$4',
        paddingVertical: '$3',
        fontSize: '$4',
        minHeight: '$6',
      },
    },
    error: {
      true: {
        borderColor: '$danger',
        focusStyle: {
          borderColor: '$danger',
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
    size: 'medium',
  },
});

// Icon button for password toggle
const IconButton = styled(XStack, {
  name: 'IconButton',
  position: 'absolute',
  right: 12,
  top: 0,
  bottom: 0,
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  pressStyle: {
    opacity: 0.7,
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
