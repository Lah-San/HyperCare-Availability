'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface LoginProps {
  onLogin: (userId: string, email: string, firstName: string, lastName: string, availability: any, isNewUser: boolean) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const checkEmail = async () => {
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Check if user exists
      const checkResponse = await fetch(`/api/user?email=${encodeURIComponent(email.trim())}`);
      const checkData = await checkResponse.json();

      if (checkData.exists) {
        // User exists - log them in
        const { user } = checkData;
        onLogin(user.userId, user.email, user.firstName, user.lastName, user.availability, false);
      } else {
        // User does not exist, show signup fields
        setIsNewUser(true);
        setIsLoading(false);
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  const handleSignup = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      setError('Please enter your first and last name');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Create new user
      const createResponse = await fetch('/api/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          availability: {},
        }),
      });

      const createData = await createResponse.json();
      
      if (createData.success) {
        const { user } = createData;
        onLogin(user.userId, user.email, user.firstName, user.lastName, user.availability, true); // isNewUser = true
      } else {
        setError('Failed to create user. Please try again.');
        setIsLoading(false);
      }
    } catch (err) {
      console.error('Signup error:', err);
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-green-50 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
            HyperCare Availability
          </CardTitle>
          <CardDescription className="text-base">
            {isNewUser ? 'Complete your profile to continue' : 'Enter your email to manage your shift availability'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email Address
            </label>
            <Input
              id="email"
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (!isNewUser ? checkEmail() : undefined)}
              disabled={isNewUser} // Disable email edit during signup
              className="text-lg"
            />
          </div>

          {isNewUser && (
            <>
              <div className="space-y-2 animated fadeIn">
                <label htmlFor="firstName" className="text-sm font-medium">
                  First Name
                </label>
                <Input
                  id="firstName"
                  type="text"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="text-lg"
                />
              </div>

              <div className="space-y-2 animated fadeIn">
                <label htmlFor="lastName" className="text-sm font-medium">
                  Last Name
                </label>
                <Input
                  id="lastName"
                  type="text"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSignup()}
                  className="text-lg"
                />
              </div>
            </>
          )}

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-md">
              {error}
            </div>
          )}

          {!isNewUser ? (
            <Button
              onClick={checkEmail}
              disabled={isLoading || !email.trim()}
              className="w-full text-lg h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
            >
              {isLoading ? 'Checking...' : 'Continue'}
            </Button>
          ) : (
             <Button
              onClick={handleSignup}
              disabled={isLoading || !firstName.trim() || !lastName.trim()}
              className="w-full text-lg h-12 bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700"
            >
              {isLoading ? 'Creating Account...' : 'Start'}
            </Button>
          )}
          
          {isNewUser && (
             <Button
              variant="link"
              onClick={() => {
                  setIsNewUser(false);
                  setFirstName('');
                  setLastName('');
                  setError('');
              }}
              className="w-full"
            >
              Back to Login
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
