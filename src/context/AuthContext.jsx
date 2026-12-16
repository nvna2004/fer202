import React, { createContext, useContext, useState, useEffect } from 'react';
import { getUserByEmail, createUser, updateUser } from '../config/api';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const saved = localStorage.getItem('fastfood_user');
            return saved ? JSON.parse(saved) : null;
        } catch (e) {
            return null;
        }
    });

    useEffect(() => {
        if (user) {
            localStorage.setItem('fastfood_user', JSON.stringify(user));
        } else {
            localStorage.removeItem('fastfood_user');
        }
    }, [user]);

    const login = async (email, password) => {
        try {
            const res = await getUserByEmail(email.trim());
            if (res.data.length === 0) {
                return { success: false, message: 'Email không tồn tại trong hệ thống!' };
            }
            const foundUser = res.data[0];
            if (foundUser.password && foundUser.password !== 'hashed_password' && foundUser.password !== password) {
                return { success: false, message: 'Mật khẩu không chính xác!' };
            }
            setUser(foundUser);
            return { success: true, user: foundUser };
        } catch (err) {
            return { success: false, message: 'Lỗi kết nối máy chủ khi đăng nhập!' };
        }
    };

    const register = async (userData) => {
        try {
            const checkRes = await getUserByEmail(userData.email.trim());
            if (checkRes.data.length > 0) {
                return { success: false, message: 'Email này đã được sử dụng!' };
            }

            const newUser = {
                id: 'U' + Date.now().toString().slice(-4),
                name: userData.name.trim(),
                email: userData.email.trim(),
                phone: userData.phone.trim(),
                password: userData.password,
                address: userData.address.trim(),
                role: 'CUSTOMER',
                createdAt: new Date().toISOString()
            };

            const res = await createUser(newUser);
            setUser(res.data);
            return { success: true, user: res.data };
        } catch (err) {
            return { success: false, message: 'Lỗi máy chủ khi đăng ký tài khoản!' };
        }
    };

    const logout = () => {
        setUser(null);
    };

    const updateProfile = async (profileData) => {
        if (!user) {
            return { success: false, message: 'Bạn chưa đăng nhập!' };
        }
        try {
            const payload = {
                name: profileData.name.trim(),
                phone: profileData.phone.trim(),
                address: profileData.address.trim()
            };
            const res = await updateUser(user.id, payload);
            setUser(res.data);
            return { success: true, user: res.data };
        } catch (err) {
            return { success: false, message: 'Lỗi máy chủ khi cập nhật thông tin!' };
        }
    };

    const changePassword = async (currentPassword, newPassword) => {
        if (!user) {
            return { success: false, message: 'Bạn chưa đăng nhập!' };
        }
        try {
            const checkRes = await getUserByEmail(user.email);
            const currentUser = checkRes.data[0] || user;

            if (
                currentUser.password &&
                currentUser.password !== 'hashed_password' &&
                currentUser.password !== currentPassword
            ) {
                return { success: false, message: 'Mật khẩu cũ không chính xác!' };
            }

            const res = await updateUser(user.id, { password: newPassword });
            setUser(res.data);
            return { success: true, user: res.data };
        } catch (err) {
            return { success: false, message: 'Lỗi máy chủ khi đổi mật khẩu!' };
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            login,
            register,
            logout,
            updateProfile,
            changePassword,
            isAdmin: user?.role === 'ADMIN'
        }}>
            {children}
        </AuthContext.Provider>
    );
};
