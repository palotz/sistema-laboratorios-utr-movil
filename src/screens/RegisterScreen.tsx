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
import { showAlert } from '../utils/alert';
import { COLORS } from '../utils/theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

type RegisterField =
  | 'nombre'
  | 'matricula'
  | 'email'
  | 'password'
  | 'confirmPassword';

export default function RegisterScreen({ navigation }: Props) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    nombre: '',
    matricula: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: RegisterField, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
  };

  const handleSubmit = async () => {
    const nombre = form.nombre.trim();
    const matricula = form.matricula.trim();
    const email = form.email.trim();

    if (!nombre || !matricula || !email || !form.password || !form.confirmPassword) {
      setError('Todos los campos son obligatorios.');
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await register({
        nombre,
        matricula,
        email,
        password: form.password,
        rol: 'USER',
      });

      showAlert(
        'Cuenta creada',
        'Tu registro fue exitoso. Inicia sesión para continuar.',
        [{ text: 'Ir al Login', onPress: () => navigation.navigate('Login') }]
      );
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'No se pudo completar el registro.';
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
              <Text style={styles.eyebrow}>REGISTRO INSTITUCIONAL / 02</Text>
              <Text style={styles.brand}>UTR</Text>
              <Text style={styles.brandSub}>LAB CONTROL</Text>
              <Text style={styles.institution}>
                {'Universidad Tecnológica El Retoño'}
              </Text>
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
              <Text style={styles.cardHeaderText}>Crea tu cuenta UTR</Text>
            </View>

            <View style={styles.cardBody}>
              <Text style={styles.cardSubtitle}>
                Una cuenta para todos tus laboratorios.
              </Text>

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              <FormInput
                label="Nombre completo"
                placeholder="Luis Gómez"
                value={form.nombre}
                onChangeText={(value) => handleChange('nombre', value)}
                style={styles.registrationInput}
              />

              <FormInput
                label="Matrícula"
                placeholder="Ej. 4314"
                value={form.matricula}
                onChangeText={(value) => handleChange('matricula', value)}
                autoCapitalize="characters"
                style={styles.registrationInput}
              />

              <FormInput
                label="Correo electrónico"
                placeholder="luis.gomez@utr.edu.mx"
                value={form.email}
                onChangeText={(value) => handleChange('email', value)}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.registrationInput}
              />

              <FormInput
                label="Contraseña"
                placeholder="••••••••••••"
                value={form.password}
                onChangeText={(value) => handleChange('password', value)}
                isPassword
                style={styles.registrationInput}
              />

              <FormInput
                label="Confirmar contraseña"
                placeholder="••••••••••••"
                value={form.confirmPassword}
                onChangeText={(value) => handleChange('confirmPassword', value)}
                isPassword
                helperText="Se creará una cuenta estándar con rol USER."
                style={styles.registrationInput}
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
                  <Text style={styles.submitBtnText}>Crear Cuenta</Text>
                )}
              </Pressable>

              <Pressable
                onPress={() => navigation.navigate('Login')}
                style={styles.linkBtn}
              >
                <Text style={styles.linkText}>
                  Ya tengo cuenta, iniciar sesión
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.footer}>Universidad Tecnológica El Retoño</Text>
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
    paddingBottom: 30,
    flexGrow: 1,
  },
  hero: {
    flexDirection: 'row',
    height: 154,
    marginBottom: 0,
    overflow: 'hidden',
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 236,
  },
  heroTextCol: {
    width: '60%',
    flexShrink: 0,
    justifyContent: 'flex-start',
    paddingLeft: 12,
    paddingTop: 13,
    zIndex: 1,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.navy,
    letterSpacing: 0.2,
    marginBottom: 24,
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
    color: COLORS.navy,
    letterSpacing: 0.6,
    marginBottom: 7,
    includeFontPadding: false,
  },
  institution: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.text,
    maxWidth: 220,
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
    alignSelf: 'flex-start',
    maxWidth: '100%',
    gap: 8,
    paddingLeft: 12,
    paddingRight: 173,
    paddingVertical: 7,
    backgroundColor: '#1E3A8A',
    overflow: 'hidden',
  },
  cardHeaderText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    includeFontPadding: false,
  },
  cardBody: {
    paddingHorizontal: 18,
    paddingTop: 19,
    paddingBottom: 18,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginBottom: 20,
    includeFontPadding: false,
  },
  registrationInput: {
    height: 44,
    borderRadius: 0,
    borderWidth: 1,
    borderColor: '#1E3A8A',
    paddingVertical: 8,
    fontSize: 15,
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
    marginTop: 4,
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
    fontSize: 15,
    fontWeight: '600',
    includeFontPadding: false,
  },
  linkBtn: {
    marginTop: 27,
    alignSelf: 'flex-start',
  },
  linkText: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
    includeFontPadding: false,
  },
  footer: {
    marginTop: 20,
    marginHorizontal: 8,
    fontSize: 12,
    color: COLORS.textMuted,
    includeFontPadding: false,
  },
});
