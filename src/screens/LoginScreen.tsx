import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthStackParamList } from '../navigation/AppNavigator';
import { useAuth } from '../context/AuthContext';
import { FormInput } from '../components/FormInput';
import { ScalePressable as Pressable } from '../components/ScalePressable';
import { COLORS } from '../utils/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: Props) {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: 'email' | 'password', value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async () => {
    const email = form.email.trim();
    if (!email || !form.password) {
      setError('Ingresa tu correo institucional y contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await login({ email, password: form.password });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.hero}>
            <Image
              source={require('../../assets/login-lab-collage.png')}
              style={styles.heroImage}
              resizeMode="stretch"
            />
            <View style={styles.heroTextCol}>
              <Text style={styles.eyebrow}>ACCESO INSTITUCIONAL / 01</Text>
              <Text style={styles.brand}>UTR</Text>
              <Text style={styles.brandSub}>LAB CONTROL</Text>
              <Text style={styles.institution}>
                {'Universidad Tecnológica\nEl Retoño'}
              </Text>
              <Text style={styles.tagline}>Tu espacio de trabajo, contigo.</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.brandGradient} pointerEvents="none">
                <View style={styles.gradientBand1} />
                <View style={styles.gradientBand2} />
                <View style={styles.gradientBand3} />
                <View style={styles.gradientBand4} />
                <View style={styles.gradientBand5} />
                <View style={styles.gradientBand6} />
                <View style={styles.gradientBand7} />
                <View style={styles.gradientBand8} />
              </View>
              <Ionicons name="desktop-outline" size={18} color="#FFFFFF" />
              <Text style={styles.cardHeaderText}>Bienvenido de nuevo</Text>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.cardSubtitle}>
                Tu espacio de trabajo comienza aquí.
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <FormInput
                label="Correo electrónico"
                placeholder="correo@utr.edu.mx"
                value={form.email}
                onChangeText={(value) => handleChange('email', value)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.inputText}
              />

              <FormInput
                label="Contraseña"
                placeholder="••••••••••••"
                value={form.password}
                onChangeText={(value) => handleChange('password', value)}
                isPassword
                helperText="Usa tu correo institucional para continuar."
                style={styles.inputText}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.submitBtn,
                  submitting && styles.submitBtnDisabled,
                  pressed && !submitting && styles.pressed,
                ]}
                onPress={handleSubmit}
                disabled={submitting}
              >
                <View style={styles.brandGradient} pointerEvents="none">
                  <View style={styles.gradientBand1} />
                  <View style={styles.gradientBand2} />
                  <View style={styles.gradientBand3} />
                  <View style={styles.gradientBand4} />
                  <View style={styles.gradientBand5} />
                  <View style={styles.gradientBand6} />
                  <View style={styles.gradientBand7} />
                  <View style={styles.gradientBand8} />
                </View>
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Iniciar Sesión</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => navigation.navigate('Register')}
                style={styles.linkBtn}
              >
                <Text style={styles.linkText}>
                  ¿No tienes cuenta? Regístrate aquí
                </Text>
              </Pressable>

              <View style={styles.cardFooter}>
                <Text style={styles.cardFooterText}>
                  UTR LAB CONTROL / SOLO ESTUDIANTES
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.bottomFooter}>
            <Text style={styles.bottomCaps}>EQUIPOS · REDES · CONOCIMIENTO</Text>
            <Text style={styles.bottomSub}>
              Universidad Tecnológica El Retoño · Servicios de TI
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F2F1',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 34,
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'stretch',
    height: 236,
    marginBottom: 4,
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroTextCol: {
    width: '60%',
    flexGrow: 0,
    flexShrink: 0,
    justifyContent: 'center',
    paddingLeft: 12,
    paddingRight: 4,
    zIndex: 1,
  },
  eyebrow: {
    fontSize: 8,
    fontWeight: '600',
    color: COLORS.navy,
    letterSpacing: 0.2,
    marginBottom: 31,
    includeFontPadding: false,
  },
  brand: {
    fontSize: 48,
    fontWeight: '900',
    fontStyle: 'italic',
    color: COLORS.navy,
    letterSpacing: -2,
    lineHeight: 49,
    includeFontPadding: false,
  },
  brandSub: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: COLORS.navy,
    marginBottom: 14,
    includeFontPadding: false,
  },
  institution: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
    color: COLORS.text,
    maxWidth: 170,
    includeFontPadding: false,
  },
  tagline: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 18,
    includeFontPadding: false,
  },
  inputText: {
    includeFontPadding: false,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: '#1C3B91',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#172554',
    shadowOffset: { width: 1, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    maxWidth: '100%',
    paddingLeft: 12,
    paddingRight: 173,
    paddingVertical: 7,
    backgroundColor: '#1E3A8A',
    borderBottomWidth: 1,
    borderBottomColor: '#6E89BE',
    overflow: 'hidden',
  },
  cardHeaderText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
    includeFontPadding: false,
  },
  cardBody: {
    paddingHorizontal: 17,
    paddingTop: 20,
    paddingBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 32,
    includeFontPadding: false,
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 6,
    padding: 10,
    marginBottom: 14,
  },
  errorText: {
    color: COLORS.dangerText,
    fontSize: 13,
    fontWeight: '600',
    includeFontPadding: false,
  },
  submitBtn: {
    width: 318,
    maxWidth: '100%',
    height: 48,
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#1E3A8A',
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    alignSelf: 'center',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#172554',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
  },
  brandGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'column',
  },
  gradientBand1: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  gradientBand2: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  gradientBand3: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  gradientBand4: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  gradientBand5: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.02)',
  },
  gradientBand6: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.07)',
  },
  gradientBand7: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.12)',
  },
  gradientBand8: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.17)',
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  pressed: {
    opacity: 0.9,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    includeFontPadding: false,
  },
  linkBtn: {
    marginTop: 25,
    alignSelf: 'flex-start',
  },
  linkText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
    textDecorationLine: 'underline',
    includeFontPadding: false,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#E1E5EA',
    marginTop: 20,
    paddingTop: 8,
  },
  cardFooterText: {
    fontSize: 8,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.6,
    includeFontPadding: false,
  },
  bottomFooter: {
    marginTop: 36,
    paddingHorizontal: 8,
  },
  bottomCaps: {
    fontSize: 9,
    fontWeight: '700',
    color: COLORS.navy,
    letterSpacing: 0.5,
    marginBottom: 12,
    includeFontPadding: false,
  },
  bottomSub: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    lineHeight: 15,
    includeFontPadding: false,
  },
});
