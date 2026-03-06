import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const GET = async () => {
    try {
        const token = await prisma.aeAccessToken.findFirst({
            orderBy: { id: 'desc' }
        });

        if (!token) {
            return NextResponse.json({
                timeRemaining: 0,
                refreshTimeRemaining: 0
            });
        }

        const now = Date.now();
        const expireTime = parseInt(token.expireTime);
        const refreshValidTime = parseInt(token.refreshTokenValidTime);

        const timeRemaining = Math.max(0, (expireTime - now) / (1000 * 60 * 60));
        const refreshTimeRemaining = Math.max(0, (refreshValidTime - now) / (1000 * 60 * 60));

        return NextResponse.json({
            timeRemaining,
            refreshTimeRemaining
        });
    } catch (error) {
        console.error('Error fetching token status:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
};
