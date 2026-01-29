import { styled, Button as TamaguiButton, GetProps } from 'tamagui';

// Base Button with professional hover/press states
export const Button = styled(TamaguiButton, {
  name: 'Button',
  borderRadius: 25,
  paddingHorizontal: '$4',
  paddingVertical: '$2.5',
  fontWeight: '600',
  fontSize: 15,
  cursor: 'pointer',
  borderWidth: 0,
  
  // Smooth transitions for web
  animation: 'fast',
  
  // Base press style
  pressStyle: {
    opacity: 0.9,
    scale: 0.98,
  },
  
  // Disabled state
  disabledStyle: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },

  variants: {
    variant: {
      primary: {
        backgroundColor: '#2B8B7B',
        color: '#FFFFFF',
        // Colored shadow for depth
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
        hoverStyle: {
          backgroundColor: '#247A6B',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.35,
          shadowRadius: 12,
          scale: 1.02,
        },
        pressStyle: {
          backgroundColor: '#1E6B5E',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.25,
          scale: 0.98,
        },
      },
      secondary: {
        backgroundColor: '#2196F3',
        color: '#FFFFFF',
        shadowColor: '#2196F3',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
        hoverStyle: {
          backgroundColor: '#1E88E5',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.3,
          scale: 1.02,
        },
        pressStyle: {
          backgroundColor: '#1976D2',
          shadowOffset: { width: 0, height: 2 },
          scale: 0.98,
        },
      },
      outline: {
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#2B8B7B',
        color: '#2B8B7B',
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        hoverStyle: {
          backgroundColor: '#E8F5F0',
          borderColor: '#247A6B',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
        },
        pressStyle: {
          backgroundColor: '#D4EDE5',
          scale: 0.98,
        },
      },
      ghost: {
        backgroundColor: 'transparent',
        color: '#2B8B7B',
        hoverStyle: {
          backgroundColor: 'rgba(43, 139, 123, 0.08)',
        },
        pressStyle: {
          backgroundColor: 'rgba(43, 139, 123, 0.12)',
          scale: 0.98,
        },
      },
      danger: {
        backgroundColor: '#EF4444',
        color: '#FFFFFF',
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
        hoverStyle: {
          backgroundColor: '#DC2626',
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.3,
          scale: 1.02,
        },
        pressStyle: {
          backgroundColor: '#B91C1C',
          scale: 0.98,
        },
      },
      dangerOutline: {
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#EF4444',
        color: '#EF4444',
        hoverStyle: {
          backgroundColor: '#FEE2E2',
        },
        pressStyle: {
          backgroundColor: '#FECACA',
          scale: 0.98,
        },
      },
      success: {
        backgroundColor: '#10B981',
        color: '#FFFFFF',
        shadowColor: '#10B981',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        elevation: 4,
        hoverStyle: {
          backgroundColor: '#059669',
          scale: 1.02,
        },
        pressStyle: {
          backgroundColor: '#047857',
          scale: 0.98,
        },
      },
      // Legacy variants for compatibility
      brandPrimary: {
        backgroundColor: '#2B8B7B',
        color: '#FFFFFF',
        shadowColor: '#2B8B7B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 4,
        hoverStyle: {
          backgroundColor: '#247A6B',
          scale: 1.02,
        },
        pressStyle: {
          backgroundColor: '#1E6B5E',
          scale: 0.98,
        },
      },
      brandOutline: {
        backgroundColor: '#FFFFFF',
        borderWidth: 2,
        borderColor: '#2B8B7B',
        color: '#2B8B7B',
        hoverStyle: {
          backgroundColor: '#E8F5F0',
        },
        pressStyle: {
          backgroundColor: '#D4EDE5',
          scale: 0.98,
        },
      },
    },
    size: {
      small: {
        paddingHorizontal: '$3',
        paddingVertical: '$1.5',
        fontSize: 13,
        height: 36,
      },
      medium: {
        paddingHorizontal: '$4',
        paddingVertical: '$2.5',
        fontSize: 15,
        height: 44,
      },
      large: {
        paddingHorizontal: '$6',
        paddingVertical: '$3',
        fontSize: 16,
        height: 52,
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
    },
    pill: {
      true: {
        borderRadius: 50,
      },
    },
    elevated: {
      true: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 8,
        elevation: 4,
      },
    },
  } as const,

  defaultVariants: {
    variant: 'primary',
    size: 'medium',
  },
});

export type ButtonProps = GetProps<typeof Button>;
