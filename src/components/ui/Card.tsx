import { styled, YStack, GetProps } from 'tamagui';

// Professional shadow styles with better depth
const elevationStyles = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  xl: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 12,
  },
  // Legacy names for compatibility
  small: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const Card = styled(YStack, {
  name: 'Card',
  backgroundColor: '#FFFFFF',
  borderRadius: 20,
  padding: '$6',
  overflow: 'hidden',
  
  // Subtle border for definition
  borderWidth: 1,
  borderColor: 'rgba(43, 139, 123, 0.1)',
  
  // Base shadow
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 12,
  elevation: 4,
  
  // Smooth animation for hover
  animation: 'medium',

  variants: {
    elevation: {
      none: elevationStyles.none,
      xs: elevationStyles.xs,
      sm: elevationStyles.sm,
      md: elevationStyles.md,
      lg: elevationStyles.lg,
      xl: elevationStyles.xl,
      // Legacy
      small: elevationStyles.small,
      medium: elevationStyles.medium,
      large: elevationStyles.large,
    },
    variant: {
      default: {
        backgroundColor: '#FFFFFF',
        borderColor: 'rgba(43, 139, 123, 0.1)',
      },
      elevated: {
        backgroundColor: '#FFFFFF',
        borderColor: 'transparent',
        shadowOpacity: 0.12,
        shadowRadius: 20,
      },
      glass: {
        backgroundColor: 'rgba(255, 255, 255, 0.85)',
        borderColor: 'rgba(255, 255, 255, 0.2)',
        // backdropFilter handled via web styles
      },
      outlined: {
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowOpacity: 0,
        elevation: 0,
      },
      filled: {
        backgroundColor: '#F3F4F6',
        borderColor: 'transparent',
        shadowOpacity: 0,
        elevation: 0,
      },
      primary: {
        backgroundColor: '#E8F5F0',
        borderColor: 'rgba(43, 139, 123, 0.15)',
      },
    },
    border: {
      true: {
        borderWidth: 1,
        borderColor: '#E5E7EB',
      },
      false: {
        borderWidth: 0,
      },
      subtle: {
        borderWidth: 1,
        borderColor: 'rgba(43, 139, 123, 0.1)',
      },
    },
    interactive: {
      true: {
        cursor: 'pointer',
        hoverStyle: {
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          borderColor: 'rgba(43, 139, 123, 0.2)',
          // Subtle lift effect
          y: -2,
        },
        pressStyle: {
          scale: 0.99,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          y: 0,
        },
      },
    },
    // Legacy alias for interactive
    pressable: {
      true: {
        cursor: 'pointer',
        hoverStyle: {
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.12,
          shadowRadius: 20,
          borderColor: 'rgba(43, 139, 123, 0.2)',
          y: -2,
        },
        pressStyle: {
          scale: 0.99,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          y: 0,
        },
      },
    },
    size: {
      sm: {
        padding: '$3',
        borderRadius: 12,
      },
      md: {
        padding: '$5',
        borderRadius: 16,
      },
      lg: {
        padding: '$6',
        borderRadius: 20,
      },
      xl: {
        padding: '$8',
        borderRadius: 24,
      },
      // Legacy
      small: {
        padding: '$3',
        borderRadius: 12,
      },
      medium: {
        padding: '$5',
        borderRadius: 16,
      },
      large: {
        padding: '$6',
        borderRadius: 20,
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
    },
    centered: {
      true: {
        alignItems: 'center',
        justifyContent: 'center',
      },
    },
  } as const,

  defaultVariants: {
    elevation: 'md',
    variant: 'default',
    size: 'lg',
  },
});

export type CardProps = GetProps<typeof Card>;
