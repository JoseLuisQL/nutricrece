import { styled, YStack, GetProps } from 'tamagui';

// Elevation shadow styles
const elevationStyles = {
  none: {},
  small: {
    shadowColor: '$shadowColor',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  medium: {
    shadowColor: '$shadowColor',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  large: {
    shadowColor: '$shadowColor',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
};

export const Card = styled(YStack, {
  name: 'Card',
  backgroundColor: '$card',
  borderRadius: '$3',
  padding: '$3',
  overflow: 'hidden',

  hoverStyle: {
    backgroundColor: '$cardHover',
  },

  variants: {
    elevation: {
      none: elevationStyles.none,
      small: elevationStyles.small,
      medium: elevationStyles.medium,
      large: elevationStyles.large,
    },
    border: {
      true: {
        borderWidth: 1,
        borderColor: '$borderColor',
      },
      false: {
        borderWidth: 0,
      },
    },
    pressable: {
      true: {
        cursor: 'pointer',
        pressStyle: {
          scale: 0.98,
          opacity: 0.9,
        },
        animation: 'fast',
      },
    },
    size: {
      small: {
        padding: '$2',
      },
      medium: {
        padding: '$3',
      },
      large: {
        padding: '$4',
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
    },
  } as const,

  defaultVariants: {
    elevation: 'small',
    border: false,
    size: 'medium',
  },
});

export type CardProps = GetProps<typeof Card>;
