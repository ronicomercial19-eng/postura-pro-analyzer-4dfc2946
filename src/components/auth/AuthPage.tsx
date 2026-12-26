import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/hooks/useAuth';
import { AlertCircle, Loader2, CheckCircle, Eye, EyeOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNavigate } from 'react-router-dom';
import loginBackgroundVideo from '@/assets/login-postura-pro.mp4.asset.json';

const glassFieldClass = 'h-12 rounded-2xl border-border/30 bg-background/20 px-4 text-foreground shadow-lg backdrop-blur-2xl placeholder:text-muted-foreground focus-visible:ring-primary/70';

const AuthPage = () => {
  // Estados do formulário
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'teacher' | 'student'>('student');
  
  // Estados de UI
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('login');
  const [showDebug, setShowDebug] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  
  const { signIn, signUp, user, loading, initialized } = useAuth();
  const navigate = useNavigate();

  // Redirecionamento se já autenticado
  useEffect(() => {
    if (user && initialized) {
      navigate('/', { replace: true });
    }
  }, [user, initialized, navigate]);

  // Função para limpar mensagens
  const clearMessages = () => {
    setError('');
    setSuccess('');
  };

  // Função para limpar formulário
  const clearForm = () => {
    setEmail('');
    setPassword('');
    setFullName('');
    setRole('student');
  };

  // Handler de login
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    
    if (!email || !password) {
      setError('Por favor, preencha todos os campos.');
      return;
    }
    
    const result = await signIn(email, password);
    
    if (!result.success) {
      setError(result.error || 'Erro ao fazer login');
    } else {
      setSuccess('Login realizado com sucesso!');
      // O redirecionamento será feito pelo useEffect
    }
  };

  // Handler de registro
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearMessages();
    
    if (!email || !password || !fullName) {
      setError('Por favor, preencha todos os campos.');
      return;
    }
    
    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    
    if (!acceptedTerms) {
      setError('É necessário aceitar os Termos de Uso, a Política de Privacidade e o processamento de imagens por IA.');
      return;
    }

    const result = await signUp(email, password, fullName, role);
    
    if (!result.success) {
      setError(result.error || 'Erro ao criar conta');
    } else {
      if (result.needsConfirmation) {
        setSuccess('Conta criada! Verifique seu email para ativar a conta.');
      } else {
        setSuccess('Conta criada com sucesso!');
        clearForm();
      }
    }
  };


  // Não renderizar até estar inicializado
  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Inicializando sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background p-4">
      <video
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        src={loginBackgroundVideo.url}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="pointer-events-none absolute inset-0 bg-background/15" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md space-y-4">
        <Card className="border-0 bg-transparent shadow-none">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-bold tracking-tight text-foreground">PosturaPro</CardTitle>
            <CardDescription className="text-foreground/75">
              Sistema de Análise Postural Inteligente
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-5">
              <TabsList className="grid h-12 w-full grid-cols-2 rounded-2xl border border-border/20 bg-background/20 p-1 backdrop-blur-2xl">
                <TabsTrigger value="login" className="rounded-xl data-[state=active]:bg-background/40 data-[state=active]:text-foreground">Entrar</TabsTrigger>
                <TabsTrigger value="register" className="rounded-xl data-[state=active]:bg-background/40 data-[state=active]:text-foreground">Criar Conta</TabsTrigger>
              </TabsList>
              
              {/* Tab de Login */}
              <TabsContent value="login">
                <form onSubmit={handleSignIn} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                      disabled={loading}
                      className={glassFieldClass}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                        minLength={6}
                        className={glassFieldClass}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={loading}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <Button type="submit" className="h-12 w-full rounded-2xl" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Entrar
                  </Button>
                </form>
                
              </TabsContent>

              {/* Tab de Registro */}
              <TabsContent value="register">
                <form onSubmit={handleSignUp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nome Completo</Label>
                    <Input
                      id="register-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Seu nome completo"
                      required
                      disabled={loading}
                      className={glassFieldClass}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="register-role">Tipo de Usuário</Label>
                    <Select 
                      value={role} 
                      onValueChange={(value: 'teacher' | 'student') => setRole(value)}
                      disabled={loading}
                    >
                      <SelectTrigger id="register-role" className={glassFieldClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="student">Aluno</SelectItem>
                        <SelectItem value="teacher">Professor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <label className="flex items-start gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      className="mt-0.5"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      disabled={loading}
                    />
                    <span>
                      Li e aceito os <a href="/termos" target="_blank" className="underline text-primary">Termos de Uso</a> e a{' '}
                      <a href="/privacidade" target="_blank" className="underline text-primary">Política de Privacidade</a>, e autorizo o
                      processamento de imagens corporais por IA (dados sensíveis — LGPD art. 11).
                    </span>
                  </label>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      required
                      disabled={loading}
                      className={glassFieldClass}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Senha</Label>
                    <div className="relative">
                      <Input
                        id="register-password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        required
                        disabled={loading}
                        minLength={6}
                        className={glassFieldClass}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                        disabled={loading}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">Mínimo 6 caracteres</p>
                  </div>
                  
                  <Button type="submit" className="h-12 w-full rounded-2xl" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Criar Conta
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
            
            {/* Mensagens de erro e sucesso */}
            {error && (
              <Alert variant="destructive" className="mt-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            {success && (
              <Alert className="border-green-200 bg-green-50 mt-4">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">{success}</AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
        
      </div>
    </div>
  );
};

export default AuthPage;
