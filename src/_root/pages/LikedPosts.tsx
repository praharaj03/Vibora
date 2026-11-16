"use client";

import { GridPostList, Loader } from "@/components/shared";
import { useGetCurrentUser } from "@/lib/react-query/queries";

const LikedPosts = () => {
  const { data: currentUser, isError, refetch } = useGetCurrentUser();

  if (isError)
    return (
      <div className="empty-state" role="alert">
        <p>Couldn&apos;t load liked posts.</p>
        <button type="button" onClick={() => void refetch()}>
          Try again
        </button>
      </div>
    );

  if (!currentUser)
    return (
      <div className="flex-center w-full h-full">
        <Loader />
      </div>
    );

  return (
    <>
      {currentUser.liked.length === 0 && (
        <p className="text-light-4">No liked posts</p>
      )}

      <GridPostList posts={currentUser.liked} showStats={false} />
    </>
  );
};

export default LikedPosts;
