import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import CustomerHome from './src/screens/CustomerHome';
import ProviderHome from './src/screens/ProviderHome';

const Stack = createStackNavigator();

export default function App() {
    return (
        <NavigationContainer>
            <Stack.Navigator initialRouteName="Login">
                <Stack.Screen name="Login" component={LoginScreen} />
                <Stack.Screen name="Register" component={RegisterScreen} />
                <Stack.Screen name="CustomerHome" component={CustomerHome} options={{ title: 'Customer Dashboard' }} />
                <Stack.Screen name="ProviderHome" component={ProviderHome} options={{ title: 'Provider Dashboard' }} />
            </Stack.Navigator>
        </NavigationContainer>
    );
}
