import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import { getSocket } from '../services/socket';
import DominoTile from '../components/DominoTile';
export const GamePage = () => {
    const { tableId } = useParams();
    const navigate = useNavigate();
    const { user, token } = useAuthStore();
    const [gameState, setGameState] = useState(null);
    const [myHand, setMyHand] = useState([]);
    const [chatMessages, setChatMessages] = useState([]);
    const [selectedTile, setSelectedTile] = useState(null);
    const [chatInput, setChatInput] = useState('');
    const socketRef = React.useRef(null);
    useEffect(() => {
        if (!user || !tableId || !token) {
            navigate('/lobby');
            return;
        }
        const socket = getSocket(token);
        socketRef.current = socket;
        // Listen for game state updates
        socket.on('game:state', (state) => {
            setGameState(state);
        });
        socket.on('game:your-tiles', (tiles) => {
            setMyHand(tiles);
        });
        socket.on('chat:message', (msg) => {
            setChatMessages((prev) => [...prev.slice(-99), msg]);
        });
        return () => {
            socket.off('game:state');
            socket.off('game:your-tiles');
            socket.off('chat:message');
        };
    }, [user, token, tableId, navigate]);
    const handlePlayTile = (tileIndex) => {
        if (selectedTile === tileIndex) {
            setSelectedTile(null);
            return;
        }
        const tile = myHand[tileIndex];
        if (!tile)
            return;
        socketRef.current?.emit('game:move', {
            type: 'place',
            tile,
            side: 'right', // default, puede ajustarse después
        }, (ok) => {
            if (ok)
                setSelectedTile(null);
        });
    };
    const handlePass = () => {
        socketRef.current?.emit('game:move', {
            type: 'pass',
        }, (ok) => {
            if (!ok)
                console.error('Could not pass');
        });
    };
    const handleSendMessage = (e) => {
        e.preventDefault();
        if (chatInput.trim()) {
            socketRef.current?.emit('chat:message', chatInput, 'table');
            setChatInput('');
        }
    };
    const handleLeaveTable = () => {
        socketRef.current?.emit('table:leave');
        navigate('/lobby');
    };
    return (_jsxs("div", { className: "min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black p-4", children: [_jsx("div", { className: "max-w-7xl mx-auto mb-4", children: _jsxs("div", { className: "flex justify-between items-center bg-red-900 p-3 rounded border border-red-800", children: [_jsxs("h1", { className: "text-lg md:text-xl font-bold text-white", children: ["Mesa #", tableId?.substring(0, 4)] }), _jsx("button", { onClick: handleLeaveTable, className: "bg-red-700 hover:bg-red-800 text-white text-sm px-3 py-1 rounded transition", children: "Salir" })] }) }), _jsxs("div", { className: "max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4", children: [_jsx("div", { className: "lg:col-span-2", children: _jsx("div", { className: "bg-gray-800 rounded-lg p-6 border border-gray-700 min-h-96 flex flex-col items-center justify-center", children: !gameState ? (_jsx("div", { className: "text-center", children: _jsx("div", { className: "text-2xl font-bold text-white mb-4", children: "Cargando juego..." }) })) : (gameState.status === 'playing' ? (_jsxs("div", { className: "w-full", children: [_jsx("div", { className: "text-center mb-4 p-2 bg-gray-700 rounded", children: _jsxs("span", { className: "text-red-400 font-bold", children: ["Turno de: ", gameState.players.find((p) => p.userId === gameState.currentTurn)?.username || '...'] }) }), _jsx("div", { className: "flex justify-center overflow-x-auto gap-2 mb-6 min-h-24 items-center", children: gameState.board && gameState.board.length > 0 ? (gameState.board.map((placedTile, idx) => (_jsx("div", { className: "flex-shrink-0", children: _jsx(DominoTile, { top: placedTile.tile.left, bottom: placedTile.tile.right, size: "medium" }) }, idx)))) : (_jsx("div", { className: "text-gray-400", children: "El tablero est\u00E1 vac\u00EDo" })) }), _jsxs("div", { className: "bg-gray-700 p-4 rounded", children: [_jsxs("h3", { className: "text-white font-bold mb-3", children: ["Mis fichas (", myHand.length, ")"] }), _jsx("div", { className: "flex justify-center gap-2 flex-wrap", children: myHand.map((tile, idx) => (_jsx("div", { onClick: () => handlePlayTile(idx), className: "cursor-pointer", children: _jsx(DominoTile, { top: tile.left, bottom: tile.right, size: "large", isSelected: selectedTile === idx, onClick: () => handlePlayTile(idx) }) }, tile.id))) })] }), gameState.currentTurn === user?.uid && (_jsx("div", { className: "flex gap-2 mt-4", children: _jsx("button", { onClick: handlePass, className: "flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-bold py-2 px-4 rounded transition", children: "Pasar" }) }))] })) : (_jsx("div", { className: "text-center", children: _jsx("div", { className: "text-2xl font-bold text-white", children: "Juego finalizado" }) }))) }) }), _jsxs("div", { className: "space-y-4", children: [gameState && (_jsxs("div", { className: "bg-gray-800 rounded-lg p-4 border border-gray-700", children: [_jsx("h3", { className: "text-white font-bold mb-3", children: "Puntuaci\u00F3n" }), _jsx("div", { className: "space-y-2", children: gameState.players.map((player) => (_jsxs("div", { className: `p-2 rounded text-sm ${player.userId === gameState.currentTurn
                                                ? 'bg-red-900 border border-red-700'
                                                : 'bg-gray-700'}`, children: [_jsx("div", { className: "text-white font-semibold", children: player.username }), _jsxs("div", { className: "text-gray-300 text-xs", children: ["Fichas: ", player.tileCount] }), _jsxs("div", { className: "text-yellow-400 font-bold", children: [gameState.scores[player.userId] || 0, " pts"] })] }, player.userId))) })] })), _jsxs("div", { className: "bg-gray-800 rounded-lg p-4 border border-gray-700 flex flex-col h-64", children: [_jsx("h3", { className: "text-white font-bold mb-3", children: "Chat" }), _jsx("div", { className: "flex-1 overflow-y-auto bg-gray-900 rounded p-2 mb-3 border border-gray-700", children: chatMessages.length > 0 ? (chatMessages.map((msg, idx) => (_jsxs("div", { className: "text-xs text-gray-300 mb-1", children: [_jsxs("span", { className: "text-red-400 font-semibold", children: [msg.username, ":"] }), " ", msg.text] }, idx)))) : (_jsx("div", { className: "text-xs text-gray-500", children: "Sin mensajes" })) }), _jsxs("form", { onSubmit: handleSendMessage, className: "flex gap-2", children: [_jsx("input", { type: "text", value: chatInput, onChange: (e) => setChatInput(e.target.value), className: "flex-1 px-2 py-1 bg-gray-700 border border-gray-600 rounded text-white text-xs placeholder-gray-500 focus:outline-none focus:border-red-500", placeholder: "Mensaje..." }), _jsx("button", { type: "submit", className: "bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition text-xs", children: "+" })] })] })] })] })] }));
};
export default GamePage;
