import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { useLobbyStore } from '../stores/lobbyStore';
import { getSocket } from '../services/socket';
export const LobbyPage = () => {
    const navigate = useNavigate();
    const { user, token, signOut } = useAuthStore();
    const { tables, users, messages, sendMessage } = useLobbyStore();
    const socketRef = React.useRef(null);
    const [chatInput, setChatInput] = useState('');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [tableConfig, setTableConfig] = useState({
        maxPlayers: 4,
        pointsToWin: 100,
        rotatingHand: true,
        isPrivate: false,
        password: '',
    });
    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (token) {
            socketRef.current = getSocket(token);
        }
    }, [user, token, navigate]);
    const handleLogout = async () => {
        await signOut();
        navigate('/login');
    };
    const handleSendMessage = (e) => {
        e.preventDefault();
        if (chatInput.trim()) {
            sendMessage(chatInput);
            setChatInput('');
        }
    };
    const handleCreateTable = () => {
        socketRef.current?.emit('table:create', tableConfig, (tableId) => {
            navigate(`/game/${tableId}`);
        });
    };
    const handleJoinTable = (tableId) => {
        socketRef.current?.emit('table:join', tableId, tableConfig.password, (success) => {
            if (success) {
                navigate(`/game/${tableId}`);
            }
            else {
                alert('No se pudo unir a la mesa');
            }
        });
    };
    return (_jsxs("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black", children: [_jsx("header", { className: "bg-red-900 border-b border-red-800 p-4", children: _jsxs("div", { className: "max-w-7xl mx-auto flex items-center justify-between", children: [_jsx("h1", { className: "text-xl md:text-2xl font-bold text-white", children: "FEDEDOMINO" }), _jsxs("div", { className: "flex items-center gap-4", children: [_jsx("span", { className: "text-sm md:text-base text-gray-300", children: user?.displayName || user?.email }), _jsx("button", { onClick: handleLogout, className: "text-sm bg-red-700 hover:bg-red-800 text-white px-3 py-1 rounded transition", children: "Salir" })] })] }) }), _jsxs("div", { className: "max-w-7xl mx-auto p-4", children: [_jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-4 mb-6", children: [_jsx("div", { className: "md:col-span-2", children: _jsxs("div", { className: "bg-gray-800 rounded-lg p-4 border border-gray-700", children: [_jsxs("div", { className: "flex justify-between items-center mb-4", children: [_jsx("h2", { className: "text-xl font-bold text-white", children: "Mesas Activas" }), _jsx("button", { onClick: () => setShowCreateModal(true), className: "bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition", children: "+ Crear Mesa" })] }), _jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto", children: tables && tables.length > 0 ? (tables.map((table) => (_jsxs("div", { className: "bg-gray-700 rounded p-3 border border-gray-600 hover:border-red-500 cursor-pointer transition", onClick: () => handleJoinTable(table.id), children: [_jsxs("div", { className: "text-sm font-bold text-red-400 mb-2", children: ["Mesa ", table.id.substring(0, 4)] }), _jsxs("div", { className: "text-xs text-gray-300 space-y-1", children: [_jsxs("div", { children: ["Jugadores: ", table.players?.length || 0, "/", table.config?.maxPlayers || 4] }), _jsxs("div", { children: ["Puntos: ", table.config?.pointsToWin || 100] }), _jsx("div", { className: "text-yellow-400 font-semibold", children: table.status === 'waiting' ? '🟢 Esperando' : '🔴 Jugando' })] })] }, table.id)))) : (_jsx("div", { className: "col-span-full text-center text-gray-400 py-6", children: "No hay mesas activas. Crea una para empezar." })) })] }) }), _jsxs("div", { className: "bg-gray-800 rounded-lg p-4 border border-gray-700", children: [_jsxs("h3", { className: "text-lg font-bold text-white mb-3", children: ["Usuarios Online (", users?.length || 0, ")"] }), _jsx("div", { className: "space-y-2 max-h-96 overflow-y-auto", children: users && users.length > 0 ? (users.map((u) => (_jsxs("div", { className: "text-sm text-gray-300 flex items-center gap-2", children: [_jsx("div", { className: "w-2 h-2 bg-green-500 rounded-full" }), u.username] }, u.userId)))) : (_jsx("div", { className: "text-xs text-gray-500", children: "Sin usuarios" })) })] })] }), _jsxs("div", { className: "bg-gray-800 rounded-lg p-4 border border-gray-700", children: [_jsx("h3", { className: "text-lg font-bold text-white mb-3", children: "Chat Global" }), _jsx("div", { className: "bg-gray-900 rounded p-3 h-32 md:h-40 overflow-y-auto mb-3 border border-gray-700", children: messages && messages.length > 0 ? (messages.map((msg, idx) => (_jsxs("div", { className: "text-xs text-gray-300 mb-1", children: [_jsxs("span", { className: "text-red-400 font-semibold", children: [msg.username, ":"] }), " ", msg.text] }, idx)))) : (_jsx("div", { className: "text-xs text-gray-500", children: "Sin mensajes" })) }), _jsxs("form", { onSubmit: handleSendMessage, className: "flex gap-2", children: [_jsx("input", { type: "text", value: chatInput, onChange: (e) => setChatInput(e.target.value), className: "flex-1 px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm placeholder-gray-500 focus:outline-none focus:border-red-500", placeholder: "Escribe un mensaje..." }), _jsx("button", { type: "submit", className: "bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded transition text-sm", children: "Enviar" })] })] })] }), showCreateModal && (_jsx("div", { className: "fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50", children: _jsxs("div", { className: "bg-gray-800 rounded-lg p-6 max-w-sm w-full border border-gray-700", children: [_jsx("h2", { className: "text-2xl font-bold text-white mb-4", children: "Crear Mesa" }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "block text-gray-300 text-sm mb-2", children: "Jugadores" }), _jsxs("select", { value: tableConfig.maxPlayers, onChange: (e) => setTableConfig({ ...tableConfig, maxPlayers: parseInt(e.target.value) }), className: "w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm", children: [_jsx("option", { value: "2", children: "2 Jugadores" }), _jsx("option", { value: "4", children: "4 Jugadores" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "block text-gray-300 text-sm mb-2", children: "Puntos a Ganar" }), _jsxs("select", { value: tableConfig.pointsToWin, onChange: (e) => setTableConfig({ ...tableConfig, pointsToWin: parseInt(e.target.value) }), className: "w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm", children: [_jsx("option", { value: "100", children: "100 puntos" }), _jsx("option", { value: "150", children: "150 puntos" }), _jsx("option", { value: "200", children: "200 puntos" })] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("input", { type: "checkbox", id: "private", checked: tableConfig.isPrivate, onChange: (e) => setTableConfig({ ...tableConfig, isPrivate: e.target.checked }), className: "w-4 h-4" }), _jsx("label", { htmlFor: "private", className: "text-gray-300 text-sm", children: "Privada" })] }), tableConfig.isPrivate && (_jsxs("div", { children: [_jsx("label", { className: "block text-gray-300 text-sm mb-2", children: "Contrase\u00F1a" }), _jsx("input", { type: "password", value: tableConfig.password, onChange: (e) => setTableConfig({ ...tableConfig, password: e.target.value }), className: "w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white text-sm" })] }))] }), _jsxs("div", { className: "flex gap-3 mt-6", children: [_jsx("button", { onClick: handleCreateTable, className: "flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded transition", children: "Crear" }), _jsx("button", { onClick: () => setShowCreateModal(false), className: "flex-1 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 rounded transition", children: "Cancelar" })] })] }) }))] }));
};
export default LobbyPage;
